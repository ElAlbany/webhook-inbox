import { createClient } from "redis";

const redisSessionClient = createClient({
  socket: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  },
});

redisSessionClient.on("connect", () => {
  console.log("Redis session client connecting...");
});

redisSessionClient.on("ready", () => {
  console.log("Redis session client ready");
});

redisSessionClient.on("error", (error) => {
  console.error("Redis session client error:", error.message);
});

export default redisSessionClient;
