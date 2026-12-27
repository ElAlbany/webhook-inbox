import "dotenv/config";

import connectDB from "./config/db.js";

import mongoose from "mongoose";

import webhookQueue from "./queues/webhookQueue.js";
import redisProducerConnection from "./config/redisProducer.js";
import redisSessionClient from "./config/redisSession.js";

const PORT = process.env.PORT || 5000;

let server;

const startServer = async () => {
  try {
    // Connect to Redis session store first
    await redisSessionClient.connect();

    console.log("Redis session store connected.");

    // Import Express only after Redis is ready
    const { default: app } = await import("./app.js");

    // Connect to MongoDB
    await connectDB();

    // Start Express only after successful connection
    server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);

    process.exit(1);
  }
};

startServer();

let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`${signal} received. Shutting down API server...`);

  server.close(async () => {
    console.log("HTTP server closed.");

    try {
      await webhookQueue.close();
      console.log("Webhook queue closed.");

      await redisProducerConnection.quit();
      console.log("Redis producer connection closed.");

      await redisSessionClient.quit();
      console.log("Redis session client closed.");

      await mongoose.disconnect();
      console.log("MongoDB connection closed.");

      console.log("API server shutdown completed.");
      process.exit(0);
    } catch (error) {
      console.error("Error during shutdown:", error);
      process.exit(1);
    }
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
