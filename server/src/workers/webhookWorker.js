import "dotenv/config";

import { Worker } from "bullmq";

import connectDB from "../config/db.js";
import redisConnection from "../config/redis.js";

import WebhookEvent from "../models/WebhookEvent.js";
import WebhookEndpoint from "../models/WebhookEndpoint.js";

const findExistingEvent = async (requestId) => {
  return WebhookEvent.findOne({ requestId });
};

const pendingTimestamps = new Map();

const recordEndpointTimestamp = (endpointId, timestamp) => {
  const currentTimestamp = pendingTimestamps.get(endpointId);

  if (!currentTimestamp || timestamp > currentTimestamp) {
    pendingTimestamps.set(endpointId, timestamp);
  }
};

let flushPromise = null;

const flushEndpointTimestamps = async () => {
  if (flushPromise) {
    return flushPromise;
  }

  if (pendingTimestamps.size === 0) {
    return true;
  }

  const snapshot = new Map(pendingTimestamps);

  flushPromise = (async () => {
    try {
      const operations = Array.from(snapshot, ([endpointId, timestamp]) => ({
        updateOne: {
          filter: { _id: endpointId },
          update: {
            $max: {
              lastReceivedAt: timestamp,
            },
          },
        },
      }));

      await WebhookEndpoint.bulkWrite(operations, {
        ordered: false,
      });

      for (const [endpointId, timestamp] of snapshot) {
        if (pendingTimestamps.get(endpointId) === timestamp) {
          pendingTimestamps.delete(endpointId);
        }
      }

      console.log(`Flushed ${snapshot.size} endpoint timestamp updates.`);

      return true;
    } catch (error) {
      console.error("Failed to flush endpoint timestamps:", error.message);

      return false;
    } finally {
      flushPromise = null;
    }
  })();

  return flushPromise;
};

const processWebhook = async (job) => {
  // console.log(`Processing job: ${job.id}`);

  if (job.name !== "capture-webhook") {
    console.log(`Skipping unsupported job: ${job.name}`);
    return;
  }

  const {
    tokenHash,
    requestId,
    method,
    headers,
    query,
    body,
    rawBodyBase64,
    contentType,
    sizeBytes,
    receivedAt,
  } = job.data;

  const endpoint = await WebhookEndpoint.findOne({ tokenHash });

  if (!endpoint || !endpoint.isActive) {
    console.log(
      `Ignoring webhook ${requestId}: endpoint not found or inactive.`,
    );

    return {
      ignored: true,
      reason: "Endpoint not found or inactive",
    };
  }

  const userId = endpoint.userId.toString();
  const endpointId = endpoint._id.toString();

  let event;

  try {
    event = await WebhookEvent.findOneAndUpdate(
      { requestId },
      {
        $setOnInsert: {
          userId,
          endpointId,
          requestId,
          method,
          headers,
          query,
          body,
          rawBody: Buffer.from(rawBodyBase64, "base64"),
          contentType,
          sizeBytes,
          receivedAt,
          persistedAt: new Date(),
        },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    event = await findExistingEvent(requestId);

    if (!event) {
      throw error;
    }
  }

  recordEndpointTimestamp(endpointId, new Date(event.receivedAt));

  // console.log(`Webhook event saved: ${event._id}`);

  return { eventId: event._id.toString() };
};

const startWorker = async () => {
  await connectDB();

  const webhookWorker = new Worker("webhook-processing", processWebhook, {
    connection: redisConnection,
    concurrency: 10,
  });

  const timestampFlushInterval = setInterval(() => {
    void flushEndpointTimestamps();
  }, 2000);

  // webhookWorker.on("completed", (job, result) => {
  //   console.log(`Job ${job.id} completed:`, result);
  // });

  webhookWorker.on("failed", (job, error) => {
    if (!job) {
      console.error("A webhook job failed:", error.message);
      return;
    }

    const attempts = job.opts.attempts || 1;
    const attemptsMade = job.attemptsMade;

    if (attemptsMade < attempts) {
      console.error(
        `Job ${job.id} failed (attempt ${attemptsMade}/${attempts}). Retrying...`,
        error.message,
      );
    } else {
      console.error(
        `Job ${job.id} permanently failed after ${attemptsMade} attempts.`,
        error.message,
      );
    }
  });
  console.log("Webhook worker started successfully");

  const shutdown = async () => {
    console.log("Shutting down webhook worker...");

    try {
      clearInterval(timestampFlushInterval);

      await webhookWorker.close();
      console.log("Webhook worker closed.");

      let flushAttempts = 0;
      const maxFlushAttempts = 3;

      while (pendingTimestamps.size > 0 && flushAttempts < maxFlushAttempts) {
        const flushed = await flushEndpointTimestamps();

        if (flushed) {
          flushAttempts = 0;
          continue;
        }

        flushAttempts++;

        if (flushAttempts < maxFlushAttempts) {
          console.log(
            `Retrying timestamp flush (${flushAttempts}/${maxFlushAttempts})...`,
          );

          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      if (pendingTimestamps.size > 0) {
        console.error(
          `Warning: ${pendingTimestamps.size} endpoint timestamps could not be flushed.`,
        );
      }

      await redisConnection.quit();
      console.log("Worker Redis connection closed.");

      console.log("Worker shutdown completed.");
      process.exit(0);
    } catch (error) {
      console.error("Worker shutdown failed:", error);
      process.exit(1);
    }
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

startWorker().catch((error) => {
  console.error("Failed to start webhook worker:", error);
  process.exit(1);
});
