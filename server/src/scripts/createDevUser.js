import "dotenv/config";

import mongoose from "mongoose";
import User from "../models/User.js";

const createDevUser = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const email = "dev@example.com";

    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        email,
        passwordHash: "development_only_hash",
      });
    }

    console.log("Development user ID:", user._id);
  } catch (error) {
    console.error(error);
  } finally {
    await mongoose.disconnect();
  }
};

createDevUser();
