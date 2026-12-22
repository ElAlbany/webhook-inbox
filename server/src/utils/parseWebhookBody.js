import querystring from "querystring";

const parseWebhookBody = (rawBody, contentType) => {
  const bodyText = rawBody.toString("utf8");

  if (!contentType) {
    return bodyText;
  }

  const mediaType = contentType.split(";")[0].trim().toLowerCase();

  if (mediaType === "application/json" || mediaType.endsWith("+json")) {
    return JSON.parse(bodyText);
  }

  if (mediaType === "application/x-www-form-urlencoded") {
    return querystring.parse(bodyText);
  }

  return bodyText;
};

export default parseWebhookBody;
