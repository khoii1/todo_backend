import { EventModel } from "../models/event.model.js";
import { ok, created, badRequest, notFound } from "../utils/http.js";

export const getAllEvents = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const filters = {
      upcoming_only: req.query.upcoming_only === "true",
      past_only: req.query.past_only === "true",
      repeat_rule: req.query.repeat_rule || undefined,
    };

    const events = await EventModel.findAll(userId, filters);
    return ok(res, events);
  } catch (error) {
    next(error);
  }
};

export const getEventById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const event = await EventModel.findById(id, userId);
    if (!event) {
      return notFound(res, "Event not found");
    }

    return ok(res, event);
  } catch (error) {
    next(error);
  }
};

export const createEvent = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { title, target_at, repeat_rule, note, color, icon, image_url } = req.body;

    if (!title || title.trim() === "") {
      return badRequest(res, "Event title is required");
    }

    if (!target_at) {
      return badRequest(res, "Target date is required");
    }

    const event = await EventModel.create(userId, {
      title: title.trim(),
      target_at,
      repeat_rule: repeat_rule || "none",
      note: note || null,
      color: color || null,
      icon: icon || null,
      image_url: image_url || null,
    });

    return created(res, event);
  } catch (error) {
    next(error);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { title, target_at, repeat_rule, note, color, icon, image_url } = req.body;

    const event = await EventModel.update(id, userId, {
      title,
      target_at,
      repeat_rule,
      note,
      color,
      icon,
      image_url,
    });

    if (!event) {
      return notFound(res, "Event not found");
    }

    return ok(res, event);
  } catch (error) {
    next(error);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const event = await EventModel.delete(id, userId);
    if (!event) {
      return notFound(res, "Event not found");
    }

    return ok(res, { message: "Event deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const getCountdown = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const countdown = await EventModel.getCountdown(id, userId);
    if (!countdown) {
      return notFound(res, "Event not found");
    }

    return ok(res, countdown);
  } catch (error) {
    next(error);
  }
};

export const getAllEventsWithCountdown = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const filters = {
      upcoming_only: req.query.upcoming_only === "true",
      past_only: req.query.past_only === "true",
      repeat_rule: req.query.repeat_rule || undefined,
    };

    const events = await EventModel.getAllWithCountdown(userId, filters);
    return ok(res, events);
  } catch (error) {
    next(error);
  }
};

export const uploadEventImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return badRequest(res, "No image file provided");
    }

    // Cloudinary trả về URL trong req.file.path
    // req.file.path là URL của ảnh trên Cloudinary
    const imageUrl = req.file.path;

    return ok(res, {
      image_url: imageUrl,
      public_id: req.file.filename, // Cloudinary public_id
    });
  } catch (error) {
    next(error);
  }
};

