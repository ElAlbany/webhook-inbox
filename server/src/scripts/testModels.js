import "dotenv/config";

import mongoose from "mongoose";

import User from "../models/User.js";
import WebhookEndpoint from "../models/WebhookEndpoint.js";
import WebhookEvent from "../models/WebhookEvent.js";

const runTests = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected to MongoDB");

    // Our tests will go here.

    // await Promise.all([
    //   User.init(),
    //   WebhookEndpoint.init(),
    //   WebhookEvent.init(),
    // ]);

    const user = await User.create({
      email: "test@example.com",
      passwordHash: "fake_hashed_password",
    });

    console.log("Created user:", user);

    const normalUser = await User.findOne({
      email: "test@example.com",
    });

    console.log("Normal query:", normalUser);

    const userWithPassword = await User.findOne({
      email: "test@example.com",
    }).select("+passwordHash");

    console.log("Query with password:", userWithPassword);

    try {
      await User.create({
        email: "test@example.com",
        passwordHash: "another_fake_hash",
      });
    } catch (error) {
      console.log("Duplicate email rejected:", error.code === 11000);
    }

    const endpoint = await WebhookEndpoint.create({
      userId: user._id,
      name: "My First Webhook",
      tokenHash: "fake_token_hash",
    });

    console.log("Created endpoint:", endpoint);

    const event = await WebhookEvent.create({
      userId: user._id,
      endpointId: endpoint._id,
      requestId: "req_001",
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "Test Client",
      },
      body: {
        event: "payment.completed",
        amount: 100,
        currency: "USD",
      },
    });

    console.log("Created event:", event);

    console.log("Model indexes initialized");
  } catch (error) {
    console.error("Test failed:", error);
  } finally {
    await Promise.all([
      WebhookEvent.collection.drop(),
      WebhookEndpoint.collection.drop(),
      User.collection.drop(),
    ]);
    await mongoose.disconnect();
  }
};

runTests();
