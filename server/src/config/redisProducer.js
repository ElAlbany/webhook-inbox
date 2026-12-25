import Redis from "ioredis";

const redisProducerConnection = new Redis({
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),

  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});

redisProducerConnection.on("connect", () => {
  console.log("Redis producer connected successfully");
});

redisProducerConnection.on("error", (error) => {
  console.error("Redis producer connection error:", error.message);
});

export default redisProducerConnection;
