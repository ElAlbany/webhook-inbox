import "dotenv/config";

import webhookQueue from "../queues/webhookQueue.js";

const retryFailedJob = async (jobId) => {
  try {
    const job = await webhookQueue.getJob(jobId);

    if (!job) {
      console.log(`Job ${jobId} not found.`);
      return;
    }

    const state = await job.getState();

    if (state !== "failed") {
      console.log(`Job ${jobId} cannot be retried. Current state: ${state}`);
      return;
    }

    await job.retry();

    console.log(`Job ${jobId} successfully moved back to the queue.`);
  } catch (error) {
    console.error(`Failed to retry job ${jobId}:`, error);
  } finally {
    await webhookQueue.close();
  }
};

const jobId = process.argv[2];

if (!jobId) {
  console.error("Please provide a job ID.");
  process.exitCode = 1;
} else {
  retryFailedJob(jobId);
}
