import "dotenv/config";

import webhookQueue from "../queues/webhookQueue.js";

const inspectQueue = async () => {
  try {
    const counts = await webhookQueue.getJobCounts(
      "waiting",
      "active",
      "delayed",
      "completed",
      "failed",
    );

    console.log("Webhook queue job counts:");
    console.table(counts);
  } catch (error) {
    console.error("Failed to inspect queue:", error);
  } finally {
    await webhookQueue.close();
  }
};

inspectQueue();
