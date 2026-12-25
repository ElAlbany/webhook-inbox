import "dotenv/config";

import { Worker } from "bullmq";

import connectDB from "../config/db.js";
import redisConnection from "../config/redis.js";

import WebhookEvent from "../models/WebhookEvent.js";
import WebhookEndpoint from "../models/WebhookEndpoint.js";

const findExistingEvent = async (requestId) => {
  return WebhookEvent.findOne({ requestId });
};

const processWebhook = async (job) => {
  console.log(`Processing job: ${job.id}`);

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
  await WebhookEndpoint.findByIdAndUpdate(endpointId, {
    lastReceivedAt: event.receivedAt,
  });

  console.log(`Webhook event saved: ${event._id}`);

  return { eventId: event._id.toString() };
};

const startWorker = async () => {
  await connectDB();

  const webhookWorker = new Worker("webhook-processing", processWebhook, {
    connection: redisConnection,
    concurrency: 10,
  });

  webhookWorker.on("completed", (job, result) => {
    console.log(`Job ${job.id} completed:`, result);
  });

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
      await webhookWorker.close();
      console.log("Webhook worker closed.");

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
