import { randomUUID } from "crypto";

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
  const requestId = randomUUID();

  await webhookQueue.add("capture-webhook", {
    tokenHash,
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
