import "dotenv/config";

import connectDB from "../config/db.js";
import redisConnection from "../config/redis.js";

import webhookQueue from "../queues/webhookQueue.js";
import WebhookEvent from "../models/WebhookEvent.js";

const testIdempotency = async () => {
  await connectDB();

  const requestId = "idempotency-test-" + Date.now();

  const jobData = {
    userId: "6b299f1c6788d2de27dff906",
    endpointId: "6b2a7a82cc208afb72e39ce4",
    requestId,
    method: "POST",
    headers: { "content-type": "application/json" },
    query: {},
    body: { message: "Testing idempotency" },
    rawBodyBase64: Buffer.from(
      JSON.stringify({ message: "Testing idempotency" }),
    ).toString("base64"),
    contentType: "application/json",
    sizeBytes: 35,
    receivedAt: new Date().toISOString(),
  };

  await webhookQueue.add("capture-webhook", jobData);
  await webhookQueue.add("capture-webhook", jobData);

  console.log("Two jobs added with the same requestId:", requestId);
};

testIdempotency()
  .catch(console.error)
  .finally(async () => {
    await redisConnection.quit();
    process.exit(0);
  });
