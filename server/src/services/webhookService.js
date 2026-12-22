import { randomUUID } from "crypto";

import WebhookEndpoint from "../models/WebhookEndpoint.js";
import WebhookEvent from "../models/WebhookEvent.js";

import hashToken from "../utils/hashToken.js";

const receiveWebhook = async ({
  token,
  method,
  headers,
  query,
  body,
  rawBody,
  contentType,
  sizeBytes,
}) => {
  const tokenHash = hashToken(token);

  const endpoint = await WebhookEndpoint.findOne({
    tokenHash,
  });

  if (!endpoint || !endpoint.isActive) {
    return null;
  }

  const event = await WebhookEvent.create({
    userId: endpoint.userId,
    endpointId: endpoint._id,
    requestId: randomUUID(),
    method,
    headers,
    query,
    body,
    rawBody,
    contentType,
    sizeBytes,
  });

  await WebhookEndpoint.findByIdAndUpdate(endpoint._id, {
    lastReceivedAt: event.receivedAt,
  });

  return event;
};

export default receiveWebhook;
