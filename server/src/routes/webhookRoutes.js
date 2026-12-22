import express from "express";

import receiveWebhookController from "../controllers/webhookController.js";

const router = express.Router();

router
  .route("/incoming/:token")
  .get(receiveWebhookController)
  .post(receiveWebhookController)
  .put(receiveWebhookController)
  .patch(receiveWebhookController)
  .delete(receiveWebhookController);

export default router;
