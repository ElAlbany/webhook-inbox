import mongoose from "mongoose";

const webhookEventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    endpointId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WebhookEndpoint",
      required: true,
    },

    requestId: {
      type: String,
      required: true,
    },

    method: {
      type: String,
      required: true,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    },

    headers: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    query: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    body: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    rawBody: {
      type: Buffer,
      default: null,
    },
    contentType: {
      type: String,
      default: null,
    },

    sizeBytes: {
      type: Number,
      default: 0,
      min: 0,
    },

    receivedAt: {
      type: Date,
      default: Date.now,
    },
    persistedAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: false,
  },
);

// Retrieve events belonging to an endpoint
webhookEventSchema.index({
  endpointId: 1,
  receivedAt: -1,
  _id: -1,
});

// Retrieve events belonging to a user
webhookEventSchema.index({
  userId: 1,
  receivedAt: -1,
});

webhookEventSchema.index({ requestId: 1 }, { unique: true });

// Support cursor pagination for a user's events.
webhookEventSchema.index({
  userId: 1,
  persistedAt: -1,
  _id: -1,
});

const WebhookEvent = mongoose.model("WebhookEvent", webhookEventSchema);

export default WebhookEvent;
