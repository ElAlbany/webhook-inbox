import {
  createEndpoint,
  getUserEndpoints,
  getEndpointById,
  deleteEndpoint,
  updateEndpointStatus,
} from "../services/endpointService.js";

const createEndpointController = async (req, res) => {
  try {
    const { name } = req.body;

    // Temporary development user ID
    const userId = req.userId;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Endpoint name is required",
      });
    }

    const result = await createEndpoint(userId, name.trim());

    return res.status(201).json({
      success: true,
      message: "Endpoint created successfully",
      data: {
        endpoint: result.endpoint,
        token: result.token,
      },
    });
  } catch (error) {
    console.error("Create endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create endpoint",
    });
  }
};

const getUserEndpointsController = async (req, res) => {
  try {
    const userId = req.userId;

    const endpoints = await getUserEndpoints(userId);

    return res.status(200).json({
      success: true,
      data: endpoints,
    });
  } catch (error) {
    console.error("Get endpoints error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve endpoints",
    });
  }
};

const getEndpointByIdController = async (req, res) => {
  try {
    const userId = req.userId;
    const { endpointId } = req.params;

    const endpoint = await getEndpointById(userId, endpointId);

    if (!endpoint) {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: endpoint,
    });
  } catch (error) {
    console.error("Get endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve endpoint",
    });
  }
};

const deleteEndpointController = async (req, res) => {
  try {
    const userId = req.userId;
    const { endpointId } = req.params;

    const endpoint = await deleteEndpoint(userId, endpointId);

    if (!endpoint) {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Endpoint deleted successfully",
    });
  } catch (error) {
    console.error("Delete endpoint error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete endpoint",
    });
  }
};

const updateEndpointStatusController = async (req, res) => {
  try {
    const userId = req.userId;
    const { endpointId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean",
      });
    }

    const endpoint = await updateEndpointStatus(userId, endpointId, isActive);

    if (!endpoint) {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Endpoint status updated successfully",
      data: endpoint,
    });
  } catch (error) {
    console.error("Update endpoint status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update endpoint status",
    });
  }
};

export {
  getUserEndpointsController,
  createEndpointController,
  getEndpointByIdController,
  deleteEndpointController,
  updateEndpointStatusController,
};
