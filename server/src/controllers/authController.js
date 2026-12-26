import argon2 from "argon2";

import User from "../models/User.js";

import { randomBytes } from "node:crypto";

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

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and explicitly include passwordHash
    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Verify password against stored Argon2 hash
    const isPasswordValid = await argon2.verify(user.passwordHash, password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Regenerate session ID to prevent session fixation
    req.session.regenerate((error) => {
      if (error) {
        return next(error);
      }

      // Associate the authenticated user with the session
      req.session.userId = user._id.toString();

      // Explicitly save session before responding
      req.session.save((error) => {
        if (error) {
          return next(error);
        }

        return res.status(200).json({
          success: true,
          message: "Login successful.",
          user: {
            id: user._id,
            email: user.email,
          },
        });
      });
    });
  } catch (error) {
    next(error);
  }
};

export const logout = (req, res, next) => {
  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie("webhook.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Logout successful.",
    });
  });
};

export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select("_id email");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCsrfToken = (req, res, next) => {
  try {
    if (!req.session.csrfToken) {
      req.session.csrfToken = randomBytes(32).toString("hex");
    }

    return res.status(200).json({
      success: true,
      csrfToken: req.session.csrfToken,
    });
  } catch (error) {
    next(error);
  }
};
