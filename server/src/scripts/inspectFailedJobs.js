import "dotenv/config";

import webhookQueue from "../queues/webhookQueue.js";

const inspectFailedJobs = async () => {
  try {
    const failedJobs = await webhookQueue.getFailed(0, 19);

    console.log(`Found ${failedJobs.length} failed jobs.`);

    for (const job of failedJobs) {
      console.log({
        jobId: job.id,
        name: job.name,
        attemptsMade: job.attemptsMade,
        failedReason: job.failedReason,
        timestamp: new Date(job.timestamp).toISOString(),
      });
    }
  } catch (error) {
    console.error("Failed to inspect jobs:", error);
  } finally {
    await webhookQueue.close();
  }
};

inspectFailedJobs();
