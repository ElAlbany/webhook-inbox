import receiveWebhook from "../services/webhookService.js";
import parseWebhookBody from "../utils/parseWebhookBody.js";

const receiveWebhookController = async (req, res) => {
  try {
    const { token } = req.params;

    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const contentType = req.headers["content-type"] || null;
    const parsedBody = parseWebhookBody(rawBody, contentType);

    const requestId = await receiveWebhook({
      token,
      method: req.method,
      headers: req.headers,
      query: req.query,
      body: parsedBody,
      rawBody,
      contentType,
      sizeBytes: rawBody.length,
    });

    if (!requestId) {
      return res.status(404).json({
        success: false,
        message: "Webhook endpoint not found or inactive",
      });
    }

    return res.status(202).json({
      success: true,
      message: "Webhook accepted for processing",
      requestId: requestId,
    });
  } catch (error) {
    console.error("Receive webhook error:", error);

    if (
      error.name === "MongoServerSelectionError" ||
      error.name === "MongoNetworkError"
    ) {
      console.error("MongoDB is unavailable.");

      return res.status(503).json({
        success: false,
        message: "Webhook service temporarily unavailable. Please retry later.",
      });
    }

    if (
      error.message?.includes("Stream isn't writeable") ||
      error.code === "ECONNREFUSED"
    ) {
      console.error("Redis is unavailable.");

      return res.status(503).json({
        success: false,
        message: "Webhook service temporarily unavailable. Please retry later.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to capture webhook",
    });
  }
};

export default receiveWebhookController;
