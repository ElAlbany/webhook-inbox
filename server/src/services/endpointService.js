import WebhookEndpoint from "../models/WebhookEndpoint.js";

import generateToken from "../utils/generateToken.js";
import hashToken from "../utils/hashToken.js";

const createEndpoint = async (userId, name) => {
  const token = generateToken();

  const tokenHash = hashToken(token);

  const endpoint = await WebhookEndpoint.create({
    userId,
    name,
    tokenHash,
  });

  return {
    endpoint,
    token,
  };
};

const getUserEndpoints = async (userId) => {
  return await WebhookEndpoint.find({ userId }).sort({ createdAt: -1 });
};

const getEndpointById = async (userId, endpointId) => {
  return await WebhookEndpoint.findOne({
    _id: endpointId,
    userId,
  });
};

const deleteEndpoint = async (userId, endpointId) => {
  return await WebhookEndpoint.findOneAndDelete({
    _id: endpointId,
    userId,
  });
};

const updateEndpointStatus = async (userId, endpointId, isActive) => {
  return await WebhookEndpoint.findOneAndUpdate(
    {
      _id: endpointId,
      userId,
    },
    {
      isActive,
    },
    {
      new: true,
      runValidators: true,
    },
  );
};

export {
  createEndpoint,
  getUserEndpoints,
  getEndpointById,
  deleteEndpoint,
  updateEndpointStatus,
};
