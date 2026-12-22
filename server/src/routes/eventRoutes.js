import express from "express";

import {
  getUserEventsController,
  getEndpointEventsController,
  getEventByIdController,
} from "../controllers/eventController.js";

const router = express.Router();

router.get("/", getUserEventsController);

router.get("/:eventId", getEventByIdController);

export default router;
