import { ReminderModel } from "../models/reminder.model.js";
import { ok, created, badRequest, notFound } from "../utils/http.js";

export const getAllReminders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const filters = {
      entity_type: req.query.entity_type || undefined,
      is_active: req.query.is_active !== undefined 
        ? req.query.is_active === "true" 
        : undefined,
    };

    const reminders = await ReminderModel.findAll(userId, filters);
    return ok(res, reminders);
  } catch (error) {
    next(error);
  }
};

export const getReminderById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const reminder = await ReminderModel.findById(id, userId);
    if (!reminder) {
      return notFound(res, "Reminder not found");
    }

    return ok(res, reminder);
  } catch (error) {
    next(error);
  }
};

export const createReminder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { entity_type, entity_id, remind_at } = req.body;

    if (!entity_type || !["task", "event"].includes(entity_type)) {
      return badRequest(res, "entity_type must be 'task' or 'event'");
    }

    if (!entity_id) {
      return badRequest(res, "entity_id is required");
    }

    if (!remind_at) {
      return badRequest(res, "remind_at is required");
    }

    const reminder = await ReminderModel.create(userId, {
      entity_type,
      entity_id: entity_id,
      remind_at: new Date(remind_at),
    });

    return created(res, reminder);
  } catch (error) {
    next(error);
  }
};

export const updateReminder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { remind_at, is_active } = req.body;

    const reminder = await ReminderModel.update(id, userId, {
      remind_at: remind_at ? new Date(remind_at) : undefined,
      is_active: is_active !== undefined ? is_active : undefined,
    });

    if (!reminder) {
      return notFound(res, "Reminder not found");
    }

    return ok(res, reminder);
  } catch (error) {
    next(error);
  }
};

export const deleteReminder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const reminder = await ReminderModel.delete(id, userId);
    if (!reminder) {
      return notFound(res, "Reminder not found");
    }

    return ok(res, { message: "Reminder deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const getUpcomingReminders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;

    const reminders = await ReminderModel.getUpcoming(userId, limit);
    return ok(res, reminders);
  } catch (error) {
    next(error);
  }
};

