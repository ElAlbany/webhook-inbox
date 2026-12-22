import { randomUUID } from "crypto";

import WebhookEndpoint from "../models/WebhookEndpoint.js";
import hashToken from "../utils/hashToken.js";
import webhookQueue from "../queues/webhookQueue.js";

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

  const endpoint = await WebhookEndpoint.findOne({ tokenHash });

  if (!endpoint || !endpoint.isActive) {
    return null;
  }

  const requestId = randomUUID();

  await webhookQueue.add("capture-webhook", {
    userId: endpoint.userId.toString(),
    endpointId: endpoint._id.toString(),
    requestId,
    method,
    headers,
    query,
    body,
    rawBodyBase64: rawBody.toString("base64"),
    contentType,
    sizeBytes,
    receivedAt: new Date().toISOString(),
  });

  return requestId;
};

export default receiveWebhook;
