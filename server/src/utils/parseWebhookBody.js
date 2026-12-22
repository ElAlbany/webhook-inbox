import querystring from "querystring";

const parseWebhookBody = (rawBody, contentType) => {
  const bodyText = rawBody.toString("utf8");

  if (!contentType) {
    return bodyText;
  }

  const mediaType = contentType.split(";")[0].trim().toLowerCase();

  if (mediaType === "application/json" || mediaType.endsWith("+json")) {
    try {
      return JSON.parse(bodyText);
    } catch {
      const error = new Error("Invalid JSON payload");
      error.status = 400;
      error.type = "invalid.json";
      throw error;
    }
  }

  if (mediaType === "application/x-www-form-urlencoded") {
    return querystring.parse(bodyText);
  }

  return bodyText;
};

export default parseWebhookBody;
