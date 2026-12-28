import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";

import redisSessionClient from "../config/redisSession.js";

// Create a Redis store with a dedicated namespace.
const createRateLimitStore = (prefix) => {
  return new RedisStore({
    sendCommand: (...args) => redisSessionClient.sendCommand(args),
    prefix,
  });
};

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  passOnStoreError: false,

  store: createRateLimitStore("webhook-inbox:rl:login:"),

  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  passOnStoreError: false,

  store: createRateLimitStore("webhook-inbox:rl:register:"),

  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});
