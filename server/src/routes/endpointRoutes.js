import express from "express";

import {
  createEndpointController,
  getUserEndpointsController,
  getEndpointByIdController,
  updateEndpointStatusController,
  deleteEndpointController,
} from "../controllers/endpointController.js";

import { getEndpointEventsController } from "../controllers/eventController.js";

const router = express.Router();

router.post("/", createEndpointController);

router.get("/", getUserEndpointsController);

router.get("/:endpointId/events", getEndpointEventsController);

router.get("/:endpointId", getEndpointByIdController);

router.patch("/:endpointId/status", updateEndpointStatusController);

router.delete("/:endpointId", deleteEndpointController);

export default router;
