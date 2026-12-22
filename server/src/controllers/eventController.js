import {
  getUserEvents,
  getEndpointEvents,
  getEventById,
} from "../services/eventService.js";

const getPaginationParams = (query) => {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 20);

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    return null;
  }

  return { page, limit };
};

const getUserEventsController = async (req, res) => {
  try {
    const pagination = getPaginationParams(req.query);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const result = await getUserEvents(
      req.userId,
      pagination.page,
      pagination.limit,
    );

    return res.status(200).json({
      success: true,
      data: result.events,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get user events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve events",
    });
  }
};

const getEndpointEventsController = async (req, res) => {
  try {
    const pagination = getPaginationParams(req.query);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const result = await getEndpointEvents(
      req.userId,
      req.params.endpointId,
      pagination.page,
      pagination.limit,
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: result.events,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get endpoint events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve endpoint events",
    });
  }
};

const getEventByIdController = async (req, res) => {
  try {
    const event = await getEventById(req.userId, req.params.eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error("Get event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve event",
    });
  }
};

export {
  getUserEventsController,
  getEndpointEventsController,
  getEventByIdController,
};
