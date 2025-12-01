import express from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import {
  saveFCMToken,
  removeFCMToken,
} from "../controllers/user.controller.js";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

// Save FCM token
router.post("/fcm-token", saveFCMToken);

// Remove FCM token
router.delete("/fcm-token", removeFCMToken);

export default router;
