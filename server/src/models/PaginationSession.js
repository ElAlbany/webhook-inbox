import mongoose from "mongoose";

const paginationSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    filters: {
      method: {
        type: String,
        enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        default: null,
      },

      endpointId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WebhookEndpoint",
        default: null,
      },

      from: {
        type: Date,
        default: null,
      },

      to: {
        type: Date,
        default: null,
      },
    },

    snapshotAt: {
      type: Date,
      required: true,
    },

    totalCount: {
      type: Number,
      required: true,
      min: 0,
    },

    pageSize: {
      type: Number,
      required: true,
      default: 60,
    },

    checkpointInterval: {
      type: Number,
      required: true,
      default: 50,
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Used when invalidating all sessions belonging to a user.
paginationSessionSchema.index({ userId: 1 });

// Automatically remove expired sessions.
paginationSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const PaginationSession =
  mongoose.models.PaginationSession ||
  mongoose.model("PaginationSession", paginationSessionSchema);

export default PaginationSession;
