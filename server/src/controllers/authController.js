import argon2 from "argon2";

import User from "../models/User.js";

export const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Check whether the email is already registered
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // Hash the password
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    // Create the user
    const user = await User.create({
      email,
      passwordHash,
    });

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: {
        id: user._id,
        email: user.email,
      },
    });
  } catch (error) {
    // Handle concurrent registration attempts
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    next(error);
  }
};
