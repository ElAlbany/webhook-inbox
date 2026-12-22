import mongoose from "mongoose";

const webhookEndpointSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    lastReceivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Index for retrieving a user's endpoints
webhookEndpointSchema.index({
  userId: 1,
  createdAt: -1,
});

const WebhookEndpoint = mongoose.model(
  "WebhookEndpoint",
  webhookEndpointSchema,
);

export default WebhookEndpoint;
