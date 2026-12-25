import "dotenv/config";

import { randomUUID } from "crypto";

import webhookQueue from "../queues/webhookQueue.js";

const testFailedJob = async () => {
  try {
    const job = await webhookQueue.add(
      "capture-webhook",
      {
        tokenHash: "test-invalid-token-hash",
        requestId: randomUUID(),
        method: "POST",
        headers: {},
        query: {},
        body: { test: true },
        rawBodyBase64: "",
        contentType: "application/json",
        sizeBytes: 13,
        receivedAt: new Date().toISOString(),
      },
      {
        attempts: 1,
        removeOnFail: false,
      },
    );

    console.log(`Test job created: ${job.id}`);
  } catch (error) {
    console.error("Failed to create test job:", error);
  } finally {
    await webhookQueue.close();
  }
};

testFailedJob();
