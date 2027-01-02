import express from "express";

import cors from "cors";
import helmet from "helmet";

import requireAuth from "./middleware/requireAuth.js";
import sessionMiddleware from "./middleware/sessionMiddleware.js";
import requireCsrf from "./middleware/requireCsrf.js";
import requireTrustedOrigin from "./middleware/requireTrustedOrigin.js";

import endpointRoutes from "./routes/endpointRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();

// Trust exactly one reverse proxy in production (Nginx).
app.set("trust proxy", process.env.NODE_ENV === "production" ? 1 : false);

// app.use((req, res, next) => {
//   console.log("Client IP Debug:", {
//     ip: req.ip,
//     remoteAddress: req.socket.remoteAddress,
//     forwardedFor: req.get("X-Forwarded-For"),
//   });

//   next();
// });

// security related HTTP headers
app.use(helmet());

// Allow frontend requests
app.use(
  cors({
    origin: process.env.APP_ORIGIN,
    credentials: true,
  }),
);

app.use(sessionMiddleware);

app.use(
  "/api/auth",
  requireTrustedOrigin,
  requireCsrf,
  express.json({ limit: "1mb" }),
  authRoutes,
);

// parse incoming json requests
// app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Webhook Inbox API is running",
  });
});

app.use(
  "/api/endpoints",
  requireTrustedOrigin,
  requireCsrf,
  requireAuth,
  express.json({ limit: "1mb" }),
  endpointRoutes,
);

app.use(
  "/api/webhooks",
  express.raw({
    type: "*/*",
    limit: "1mb",
  }),
  webhookRoutes,
);

app.use(
  "/api/events",
  requireTrustedOrigin,
  requireCsrf,
  requireAuth,
  express.json({ limit: "1mb" }),
  eventRoutes,
);

app.use((err, req, res, next) => {
  console.error("Request error:", err);

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request payload is too large. Maximum size is 1 MB.",
    });
  }

  if (err.type === "invalid.json" || err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default app;
