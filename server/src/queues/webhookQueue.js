import { Queue } from "bullmq";
import redisProducerConnection from "../config/redisProducer.js";

const webhookQueue = new Queue("webhook-processing", {
  connection: redisProducerConnection,
  defaultJobOptions: {
    attempts: 10,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
    removeOnComplete: {
      age: 24 * 3600,
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 24 * 3600,
      count: 5000,
    },
  },
});

export default webhookQueue;
