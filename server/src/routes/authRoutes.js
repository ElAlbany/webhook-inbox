import express from "express";

import {
  register,
  login,
  logout,
  getCurrentUser,
  getCsrfToken,
} from "../controllers/authController.js";
import validateRequest from "../middleware/validateRequest.js";
import { registerSchema, loginSchema } from "../validations/authSchemas.js";
import requireAuth from "../middleware/requireAuth.js";

const router = express.Router();

router.get("/csrf", getCsrfToken);

router.post("/register", validateRequest(registerSchema), register);

router.post("/login", validateRequest(loginSchema), login);

router.post("/logout", logout);

router.get("/me", requireAuth, getCurrentUser);

export default router;
