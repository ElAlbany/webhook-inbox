import receiveWebhook from "../services/webhookService.js";
import parseWebhookBody from "../utils/parseWebhookBody.js";

const receiveWebhookController = async (req, res) => {
  try {
    const { token } = req.params;

    const rawBody = req.body;
    const contentType = req.headers["content-type"] || null;
    const parsedBody = parseWebhookBody(rawBody, contentType);

    const event = await receiveWebhook({
      token,
      method: req.method,
      headers: req.headers,
      query: req.query,
      body: parsedBody,
      rawBody,
      contentType,
      sizeBytes: rawBody.length,
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Webhook endpoint not found or inactive",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Webhook captured successfully",
      requestId: event.requestId,
    });
  } catch (error) {
    console.error("Receive webhook error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to capture webhook",
    });
  }
};

export default receiveWebhookController;
