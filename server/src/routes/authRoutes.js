import express from "express";

import {
  register,
  login,
  logout,
  getCurrentUser,
  getCsrfToken,
} from "../controllers/authController.js";

import {
  loginLimiter,
  registerLimiter,
} from "../middleware/authRateLimiters.js";
import validateRequest from "../middleware/validateRequest.js";
import requireAuth from "../middleware/requireAuth.js";

import { registerSchema, loginSchema } from "../validations/authSchemas.js";

const router = express.Router();

router.get("/csrf", getCsrfToken);

router.post(
  "/register",
  registerLimiter,
  validateRequest(registerSchema),
  register,
);

router.post("/login", loginLimiter, validateRequest(loginSchema), login);

router.post("/logout", logout);

router.get("/me", requireAuth, getCurrentUser);

export default router;
