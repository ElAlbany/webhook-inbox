import express from "express";

import cors from "cors";
import helmet from "helmet";

import devAuth from "./middleware/devAuth.js";
import endpointRoutes from "./routes/endpointRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";

const app = express();

// security related HTTP headers
app.use(helmet());

// Allow frontend requests
app.use(cors());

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
  devAuth,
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

app.use("/api/events", devAuth, eventRoutes);

export default app;
