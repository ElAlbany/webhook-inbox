import express from "express";

import {
  getUserEventsController,
  getEventByIdController,
  createEventPaginationSessionController,
  getEventPaginationPageController,
} from "../controllers/eventController.js";

const router = express.Router();

router.get("/", getUserEventsController);

router.post("/sessions", createEventPaginationSessionController);

router.get("/sessions/:sessionId", getEventPaginationPageController);

router.get("/:eventId", getEventByIdController);

export default router;
