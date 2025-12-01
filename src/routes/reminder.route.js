import express from "express";
import {
  getAllReminders,
  getReminderById,
  createReminder,
  updateReminder,
  deleteReminder,
  getUpcomingReminders,
} from "../controllers/reminder.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import Joi from "joi";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

const createReminderSchema = Joi.object({
  body: Joi.object({
    entity_type: Joi.string().valid("task", "event").required(),
    entity_id: Joi.number().integer().required(),
    remind_at: Joi.date().iso().required(),
  }),
});

const updateReminderSchema = Joi.object({
  body: Joi.object({
    remind_at: Joi.date().iso().optional(),
    is_active: Joi.boolean().optional(),
  }),
});

router.get("/", getAllReminders);
router.get("/upcoming", getUpcomingReminders);
router.get("/:id", getReminderById);
router.post("/", validate(createReminderSchema), createReminder);
router.put("/:id", validate(updateReminderSchema), updateReminder);
router.delete("/:id", deleteReminder);

export default router;

