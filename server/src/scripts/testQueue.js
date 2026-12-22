import "dotenv/config";
import webhookQueue from "../queues/webhookQueue.js";
import redisConnection from "../config/redis.js";

const testQueue = async () => {
  try {
    const job = await webhookQueue.add("test-job", {
      message: "Hello from Webhook Inbox!",
      createdAt: new Date().toISOString(),
    });

    console.log("Job added successfully:", job.id);

    const waitingCount = await webhookQueue.getWaitingCount();

    console.log("Waiting jobs:", waitingCount);
  } catch (error) {
    console.error("Queue test failed:", error);
  } finally {
    await webhookQueue.close();
    await redisConnection.quit();
  }
};

testQueue();
