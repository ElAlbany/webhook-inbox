import WebhookEvent from "../models/WebhookEvent.js";
import WebhookEndpoint from "../models/WebhookEndpoint.js";

const getUserEvents = async (userId, page, limit) => {
  const skip = (page - 1) * limit;

  const [events, total] = await Promise.all([
    WebhookEvent.find({ userId })
      .sort({ receivedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    WebhookEvent.countDocuments({ userId }),
  ]);

  return {
    events,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getEndpointEvents = async (userId, endpointId, page, limit) => {
  const endpoint = await WebhookEndpoint.findOne({
    _id: endpointId,
    userId,
  }).select("_id");

  if (!endpoint) {
    return null;
  }

  const skip = (page - 1) * limit;

  const [events, total] = await Promise.all([
    WebhookEvent.find({
      endpointId,
      userId,
    })
      .sort({ receivedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    WebhookEvent.countDocuments({
      endpointId,
      userId,
    }),
  ]);

  return {
    events,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getEventById = async (userId, eventId) => {
  return await WebhookEvent.findOne({
    _id: eventId,
    userId,
  }).lean();
};

export { getUserEvents, getEndpointEvents, getEventById };
