import express from "express";
import {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getCountdown,
  getAllEventsWithCountdown,
  uploadEventImage,
} from "../controllers/event.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";
import Joi from "joi";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

const createEventSchema = Joi.object({
  body: Joi.object({
    title: Joi.string().required(),
    target_at: Joi.date().iso().required(),
    repeat_rule: Joi.string().valid("none", "yearly", "monthly", "weekly", "daily").optional(),
    note: Joi.string().allow("").optional(),
    color: Joi.string().optional(),
    icon: Joi.string().optional(),
    image_url: Joi.string().uri().optional(),
  }),
});

const updateEventSchema = Joi.object({
  body: Joi.object({
    title: Joi.string().optional(),
    target_at: Joi.date().iso().optional(),
    repeat_rule: Joi.string().valid("none", "yearly", "monthly", "weekly", "daily").optional(),
    note: Joi.string().allow("").optional(),
    color: Joi.string().optional(),
    icon: Joi.string().optional(),
    image_url: Joi.string().uri().optional(),
  }),
});

router.get("/", getAllEvents);
router.get("/with-countdown", getAllEventsWithCountdown);
router.get("/:id", getEventById);
router.get("/:id/countdown", getCountdown);
router.post("/upload-image", upload.single("image"), uploadEventImage);
router.post("/", validate(createEventSchema), createEvent);
router.put("/:id", validate(updateEventSchema), updateEvent);
router.delete("/:id", deleteEvent);

export default router;

