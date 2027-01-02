import mongoose from "mongoose";

const ALLOWED_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

const ISO_DATE_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

const parseDate = (value, fieldName) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string" || !ISO_DATE_PATTERN.test(value)) {
    throw new Error(`${fieldName} must be a valid ISO 8601 timestamp.`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${fieldName} must be a valid ISO 8601 timestamp.`);
  }

  return date;
};

const normalizeEventFilters = (input = {}) => {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Filters must be an object.");
  }

  const allowedFields = ["method", "endpointId", "from", "to"];

  const unknownFields = Object.keys(input).filter(
    (field) => !allowedFields.includes(field),
  );

  if (unknownFields.length > 0) {
    throw new Error(`Unsupported filters: ${unknownFields.join(", ")}`);
  }

  let method = input.method ?? null;

  if (method !== null) {
    if (typeof method !== "string") {
      throw new Error("Invalid HTTP method.");
    }

    method = method.toUpperCase();

    if (!ALLOWED_METHODS.includes(method)) {
      throw new Error("Invalid HTTP method.");
    }
  }

  const endpointId = input.endpointId ?? null;

  if (
    endpointId !== null &&
    (typeof endpointId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(endpointId) ||
      !mongoose.Types.ObjectId.isValid(endpointId))
  ) {
    throw new Error("Invalid endpoint ID.");
  }

  const from = parseDate(input.from, "from");
  const to = parseDate(input.to, "to");

  if (from && to && from > to) {
    throw new Error("'from' cannot be later than 'to'.");
  }

  return {
    method,
    endpointId,
    from,
    to,
  };
};

const buildEventFilter = ({ userId, filters, snapshotAt }) => {
  const query = {
    userId,
    persistedAt: {
      $lt: snapshotAt,
    },
  };

  if (filters.method) {
    query.method = filters.method;
  }

  if (filters.endpointId) {
    query.endpointId = new mongoose.Types.ObjectId(filters.endpointId);
  }

  if (filters.from || filters.to) {
    query.receivedAt = {};

    if (filters.from) {
      query.receivedAt.$gte = filters.from;
    }

    if (filters.to) {
      query.receivedAt.$lte = filters.to;
    }
  }

  return query;
};

const buildNextCursorFilter = (cursor) => {
  return {
    $or: [
      {
        persistedAt: {
          $lt: cursor.persistedAt,
        },
      },
      {
        persistedAt: cursor.persistedAt,
        _id: {
          $lt: new mongoose.Types.ObjectId(cursor.eventId),
        },
      },
    ],
  };
};

const buildPreviousCursorFilter = (cursor) => {
  return {
    $or: [
      {
        persistedAt: {
          $gt: cursor.persistedAt,
        },
      },
      {
        persistedAt: cursor.persistedAt,
        _id: {
          $gt: new mongoose.Types.ObjectId(cursor.eventId),
        },
      },
    ],
  };
};

export {
  normalizeEventFilters,
  buildEventFilter,
  buildNextCursorFilter,
  buildPreviousCursorFilter,
};
