import mongoose from "mongoose";

const cursorCheckpointSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PaginationSession",
      required: true,
    },

    pageNumber: {
      type: Number,
      required: true,
      min: 2,
      validate: {
        validator: Number.isInteger,
        message: "Page number must be an integer.",
      },
    },

    cursor: {
      persistedAt: {
        type: Date,
        required: true,
      },

      eventId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
      },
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

// A session can have only one checkpoint for a particular page.
cursorCheckpointSchema.index({ sessionId: 1, pageNumber: 1 }, { unique: true });

// Automatically remove expired checkpoints.
cursorCheckpointSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const CursorCheckpoint =
  mongoose.models.CursorCheckpoint ||
  mongoose.model("CursorCheckpoint", cursorCheckpointSchema);

export default CursorCheckpoint;
