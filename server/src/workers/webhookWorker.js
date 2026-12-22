import "dotenv/config";

import { Worker } from "bullmq";

import connectDB from "../config/db.js";
import redisConnection from "../config/redis.js";

import WebhookEvent from "../models/WebhookEvent.js";
import WebhookEndpoint from "../models/WebhookEndpoint.js";

const processWebhook = async (job) => {
  console.log(`Processing job: ${job.id}`);

  if (job.name !== "capture-webhook") {
    console.log(`Skipping unsupported job: ${job.name}`);
    return;
  }

  const {
    userId,
    endpointId,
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

  const event = await WebhookEvent.create({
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
  });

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
    concurrency: 5,
  });

  webhookWorker.on("completed", (job, result) => {
    console.log(`Job ${job.id} completed:`, result);
  });

  webhookWorker.on("failed", (job, error) => {
    console.error(`Job ${job?.id} failed:`, error.message);
  });

  console.log("Webhook worker started successfully");

  const shutdown = async () => {
    console.log("Shutting down webhook worker...");

    await webhookWorker.close();
    await redisConnection.quit();

    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

startWorker().catch((error) => {
  console.error("Failed to start webhook worker:", error);
  process.exit(1);
});
