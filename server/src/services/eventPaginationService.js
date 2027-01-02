import WebhookEvent from "../models/WebhookEvent.js";
import WebhookEndpoint from "../models/WebhookEndpoint.js";
import PaginationSession from "../models/PaginationSession.js";

import mongoose from "mongoose";

import {
  normalizeEventFilters,
  buildEventFilter,
  buildNextCursorFilter,
  buildPreviousCursorFilter,
} from "../utils/eventPagination.js";

import CursorCheckpoint from "../models/CursorCheckpoint.js";

const PAGE_SIZE = 60;
const CHECKPOINT_INTERVAL = 50;
const SESSION_TTL_MS = 15 * 60 * 1000;

const findActivePaginationSession = async (userId, sessionId) => {
  // Validate the session ID before querying MongoDB.
  if (
    typeof sessionId !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(sessionId) ||
    !mongoose.Types.ObjectId.isValid(sessionId)
  ) {
    const error = new Error("Invalid pagination session ID.");
    error.status = 400;
    throw error;
  }

  // A session must belong to the authenticated user.
  const session = await PaginationSession.findOne({
    _id: sessionId,
    userId,
  });

  if (!session) {
    const error = new Error("Pagination session not found.");
    error.status = 404;
    throw error;
  }

  // TTL deletion is asynchronous, so enforce expiry here too.
  if (session.expiresAt <= new Date()) {
    const error = new Error("Pagination session has expired.");
    error.status = 410;
    throw error;
  }

  return session;
};

const fetchEventsAfterCursor = async (session, cursor) => {
  // Rebuild the original session query.
  const baseFilter = buildEventFilter({
    userId: session.userId,
    filters: session.filters,
    snapshotAt: session.snapshotAt,
  });

  // Combine the original filters with the cursor boundary.
  const eventFilter = {
    $and: [baseFilter, buildNextCursorFilter(cursor)],
  };

  // Fetch one extra event to determine whether another page exists.
  const eventsWithExtra = await WebhookEvent.find(eventFilter)
    .sort({
      persistedAt: -1,
      _id: -1,
    })
    .limit(session.pageSize + 1)
    .lean();

  const hasNextPage = eventsWithExtra.length > session.pageSize;

  return {
    events: eventsWithExtra.slice(0, session.pageSize),
    hasNextPage,
  };
};

const fetchEventsBeforeCursor = async (session, cursor) => {
  // Rebuild the original session query.
  const baseFilter = buildEventFilter({
    userId: session.userId,
    filters: session.filters,
    snapshotAt: session.snapshotAt,
  });

  // Find events newer than the supplied cursor.
  const eventFilter = {
    $and: [baseFilter, buildPreviousCursorFilter(cursor)],
  };

  // Fetch in ascending order to get the nearest previous events.
  const eventsWithExtra = await WebhookEvent.find(eventFilter)
    .sort({
      persistedAt: 1,
      _id: 1,
    })
    .limit(session.pageSize + 1)
    .lean();

  const hasPreviousPage = eventsWithExtra.length > session.pageSize;

  // Keep the nearest page and restore newest-first ordering.
  const events = eventsWithExtra.slice(0, session.pageSize).reverse();

  return {
    events,
    hasPreviousPage,
  };
};
const findNearestCheckpoint = async (sessionId, targetPage) => {
  return CursorCheckpoint.findOne({
    sessionId,
    pageNumber: {
      $lte: targetPage,
    },
  })
    .sort({
      pageNumber: -1,
    })
    .lean();
};

const createCursorCheckpoint = async (session, pageNumber, lastEvent) => {
  // Only create checkpoints at configured interval boundaries.
  if (pageNumber <= 1 || (pageNumber - 1) % session.checkpointInterval !== 0) {
    return null;
  }

  if (!lastEvent) {
    throw new Error("Cannot create a checkpoint without a boundary event.");
  }

  const checkpointData = {
    sessionId: session._id,
    pageNumber,
    cursor: {
      persistedAt: lastEvent.persistedAt,
      eventId: lastEvent._id,
    },
    expiresAt: session.expiresAt,
  };

  try {
    // $setOnInsert ensures an existing checkpoint is never overwritten.
    return await CursorCheckpoint.findOneAndUpdate(
      {
        sessionId: session._id,
        pageNumber,
      },
      {
        $setOnInsert: checkpointData,
      },
      {
        upsert: true,
        new: true,
      },
    ).lean();
  } catch (error) {
    // Another request may have created this checkpoint concurrently.
    if (error.code === 11000) {
      return CursorCheckpoint.findOne({
        sessionId: session._id,
        pageNumber,
      }).lean();
    }

    throw error;
  }
};

const createPaginationSession = async (userId, inputFilters = {}) => {
  // 1. Validate and normalize the requested filters.
  const filters = normalizeEventFilters(inputFilters);

  // 2. Verify endpoint ownership when an endpoint filter is provided.
  if (filters.endpointId) {
    const endpoint = await WebhookEndpoint.findOne({
      _id: filters.endpointId,
      userId,
    }).select("_id");

    if (!endpoint) {
      const error = new Error("Endpoint not found.");
      error.status = 404;
      throw error;
    }
  }

  // 3. Establish the visibility boundary for this session.
  const snapshotAt = new Date();

  // 4. Build the MongoDB query using the normalized filters.
  const eventFilter = buildEventFilter({
    userId,
    filters,
    snapshotAt,
  });

  // 5. Count matching events and retrieve the first page.
  const [totalCount, eventsWithExtra] = await Promise.all([
    WebhookEvent.countDocuments(eventFilter),

    WebhookEvent.find(eventFilter)
      .sort({
        persistedAt: -1,
        _id: -1,
      })
      .limit(PAGE_SIZE + 1)
      .lean(),
  ]);

  // 6. The extra event tells us whether another page exists.
  const hasNextPage = eventsWithExtra.length > PAGE_SIZE;
  const events = eventsWithExtra.slice(0, PAGE_SIZE);

  // 7. Create the pagination session.
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  const session = await PaginationSession.create({
    userId,
    filters,
    snapshotAt,
    totalCount,
    pageSize: PAGE_SIZE,
    checkpointInterval: CHECKPOINT_INTERVAL,
    expiresAt,
  });

  // 8. Return page 1 and its navigation metadata.
  return {
    events,
    pagination: {
      sessionId: session._id,
      currentPage: 1,
      pageSize: PAGE_SIZE,
      totalEvents: totalCount,
      totalPages: Math.ceil(totalCount / PAGE_SIZE),
      hasPreviousPage: false,
      hasNextPage,
      filters: session.filters,
      expiresAt: session.expiresAt,
    },
  };
};

const fetchFirstPage = async (session) => {
  const eventFilter = buildEventFilter({
    userId: session.userId,
    filters: session.filters,
    snapshotAt: session.snapshotAt,
  });

  const eventsWithExtra = await WebhookEvent.find(eventFilter)
    .sort({
      persistedAt: -1,
      _id: -1,
    })
    .limit(session.pageSize + 1)
    .lean();

  const hasNextPage = eventsWithExtra.length > session.pageSize;

  return {
    events: eventsWithExtra.slice(0, session.pageSize),
    hasNextPage,
  };
};

const fetchPageByNumber = async (session, targetPage) => {
  // Page 1 does not require a checkpoint.
  if (targetPage === 1) {
    return fetchFirstPage(session);
  }

  const totalPages = Math.ceil(session.totalCount / session.pageSize);

  // The last page can be retrieved directly without checkpoint traversal.
  if (targetPage === totalPages) {
    return fetchLastPage(session);
  }

  // Find the closest checkpoint that doesn't exceed the target.
  const checkpoint = await findNearestCheckpoint(session._id, targetPage);

  let currentPage;
  let cursor;
  let currentEvents;
  let hasNextPage;

  if (checkpoint) {
    // A checkpoint for page N contains the cursor after page N - 1.
    currentPage = checkpoint.pageNumber - 1;
    cursor = checkpoint.cursor;
  } else {
    // Without a checkpoint, begin at page 1.
    const firstPage = await fetchFirstPage(session);

    currentPage = 1;
    currentEvents = firstPage.events;
    hasNextPage = firstPage.hasNextPage;

    if (targetPage === 1) {
      return firstPage;
    }

    const lastEvent = currentEvents.at(-1);

    if (!lastEvent) {
      throw new Error("Cannot traverse an empty pagination page.");
    }

    cursor = {
      persistedAt: lastEvent.persistedAt,
      eventId: lastEvent._id,
    };

    if (!cursor) {
      throw new Error("Cannot traverse an empty pagination page.");
    }
  }

  // Advance one page at a time until reaching the requested page.
  while (currentPage < targetPage) {
    const nextPage = currentPage + 1;

    // Create a checkpoint before retrieving its corresponding page.
    if (nextPage > 1 && (nextPage - 1) % session.checkpointInterval === 0) {
      await createCursorCheckpoint(session, nextPage, {
        persistedAt: cursor.persistedAt,
        _id: cursor.eventId,
      });
    }

    const result = await fetchEventsAfterCursor(session, cursor);

    currentEvents = result.events;
    hasNextPage = result.hasNextPage;
    currentPage = nextPage;

    if (currentEvents.length === 0) {
      throw new Error("Unable to retrieve the requested pagination page.");
    }

    // The last event becomes the boundary for the following page.
    const lastEvent = currentEvents.at(-1);

    cursor = {
      persistedAt: lastEvent.persistedAt,
      eventId: lastEvent._id,
    };
  }

  return {
    events: currentEvents,
    hasNextPage,
  };
};

const fetchLastPage = async (session) => {
  const eventFilter = buildEventFilter({
    userId: session.userId,
    filters: session.filters,
    snapshotAt: session.snapshotAt,
  });

  const events = await WebhookEvent.find(eventFilter)
    .sort({
      persistedAt: 1,
      _id: 1,
    })
    .limit(session.pageSize)
    .lean();

  return {
    events: events.reverse(),
    hasNextPage: false,
  };
};

const getPaginationPage = async (userId, sessionId, requestedPage) => {
  // 1. Validate the requested page number.
  if (!Number.isInteger(requestedPage) || requestedPage < 1) {
    const error = new Error("Page number must be a positive integer.");
    error.status = 400;
    throw error;
  }

  // 2. Retrieve and validate the pagination session.
  const session = await findActivePaginationSession(userId, sessionId);

  // 3. Calculate the number of available pages.
  const totalPages = Math.ceil(session.totalCount / session.pageSize);

  // An empty session still allows page 1 to return an empty result.
  const maximumPage = Math.max(1, totalPages);

  if (requestedPage > maximumPage) {
    const error = new Error("Requested page does not exist.");
    error.status = 400;
    throw error;
  }

  // 4. Retrieve the requested page.
  const result = await fetchPageByNumber(session, requestedPage);

  // 5. Refresh the session's sliding expiration.
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await Promise.all([
    PaginationSession.updateOne(
      {
        _id: session._id,
        userId,
      },
      {
        $set: { expiresAt },
      },
    ),

    CursorCheckpoint.updateMany(
      {
        sessionId: session._id,
      },
      {
        $set: { expiresAt },
      },
    ),
  ]);

  // 6. Return events and navigation metadata.
  return {
    events: result.events,
    pagination: {
      sessionId: session._id,
      currentPage: requestedPage,
      pageSize: session.pageSize,
      totalEvents: session.totalCount,
      totalPages,
      hasPreviousPage: requestedPage > 1,
      hasNextPage: requestedPage < totalPages,
      filters: session.filters,
      expiresAt,
    },
  };
};

export { createPaginationSession, getPaginationPage };
