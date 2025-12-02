import mongoose from "../config/db.js";

const eventSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    target_at: {
      type: Date,
      required: true,
      index: true,
    },
    repeat_rule: {
      type: String,
      enum: ["none", "yearly", "monthly", "weekly", "daily"],
      default: "none",
    },
    note: {
      type: String,
      trim: true,
    },
    color: {
      type: String,
      trim: true,
    },
    icon: {
      type: String,
      trim: true,
    },
    image_url: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Indexes
eventSchema.index({ user_id: 1, target_at: 1 });
eventSchema.index({ user_id: 1, created_at: -1 });

const Event = mongoose.model("Event", eventSchema);

export const EventModel = {
  // Get all events for a user with optional filters
  findAll: async (userId, filters = {}) => {
    const query = { user_id: userId };

    // Filter by upcoming/past events
    if (filters.upcoming_only) {
      query.target_at = { $gte: new Date() };
    }

    if (filters.past_only) {
      query.target_at = { $lt: new Date() };
    }

    // Filter by repeat rule
    if (filters.repeat_rule) {
      query.repeat_rule = filters.repeat_rule;
    }

    const events = await Event.find(query).sort({ target_at: 1 }).lean();

    return events.map((event) => {
      const result = {
        id: event._id ? event._id.toString() : null,
        title: event.title || null,
        repeat_rule: event.repeat_rule || "none",
        note: event.note || null,
        color: event.color || null,
        icon: event.icon || null,
        image_url: event.image_url || null,
        target_at: event.target_at
          ? event.target_at instanceof Date
            ? event.target_at.toISOString()
            : new Date(event.target_at).toISOString()
          : null,
        created_at: event.created_at
          ? event.created_at instanceof Date
            ? event.created_at.toISOString()
            : new Date(event.created_at).toISOString()
          : null,
        updated_at: event.updated_at
          ? event.updated_at instanceof Date
            ? event.updated_at.toISOString()
            : new Date(event.updated_at).toISOString()
          : null,
      };
      return result;
    });
  },

  // Get single event by ID
  findById: async (id, userId) => {
    const event = await Event.findOne({ _id: id, user_id: userId }).lean();
    if (!event) return null;

    return {
      id: event._id ? event._id.toString() : null,
      title: event.title || null,
      repeat_rule: event.repeat_rule || "none",
      note: event.note || null,
      color: event.color || null,
      icon: event.icon || null,
      image_url: event.image_url || null,
      target_at: event.target_at
        ? event.target_at instanceof Date
          ? event.target_at.toISOString()
          : new Date(event.target_at).toISOString()
        : null,
      created_at: event.created_at
        ? event.created_at instanceof Date
          ? event.created_at.toISOString()
          : new Date(event.created_at).toISOString()
        : null,
      updated_at: event.updated_at
        ? event.updated_at instanceof Date
          ? event.updated_at.toISOString()
          : new Date(event.updated_at).toISOString()
        : null,
    };
  },

  // Create new event
  create: async (
    userId,
    { title, target_at, repeat_rule, note, color, icon, image_url }
  ) => {
    // Parse target_at - frontend now sends UTC time with Z suffix
    // This represents the exact moment in time the user selected
    const targetDate = new Date(target_at);

    const event = new Event({
      user_id: userId,
      title: title.trim(),
      target_at: targetDate,
      repeat_rule: repeat_rule || "none",
      note: note?.trim() || null,
      color: color || null,
      icon: icon || null,
      image_url: image_url || null,
    });

    await event.save();
    return await EventModel.findById(event._id, userId);
  },

  // Update event
  update: async (
    id,
    userId,
    { title, target_at, repeat_rule, note, color, icon, image_url }
  ) => {
    const updateData = {};

    if (title !== undefined) updateData.title = title.trim();
    if (target_at !== undefined) {
      // Parse target_at - frontend now sends UTC time with Z suffix
      updateData.target_at = new Date(target_at);
    }
    if (repeat_rule !== undefined) updateData.repeat_rule = repeat_rule;
    if (note !== undefined) updateData.note = note?.trim() || null;
    if (color !== undefined) updateData.color = color || null;
    if (icon !== undefined) updateData.icon = icon || null;
    if (image_url !== undefined) updateData.image_url = image_url || null;

    const event = await Event.findOneAndUpdate(
      { _id: id, user_id: userId },
      updateData,
      { new: true }
    ).lean();

    if (!event) return null;

    return await EventModel.findById(id, userId);
  },

  // Delete event
  delete: async (id, userId) => {
    const result = await Event.findOneAndDelete({ _id: id, user_id: userId });
    return result ? { id: result._id } : null;
  },

  // Calculate countdown for an event
  getCountdown: async (id, userId) => {
    const event = await Event.findOne({ _id: id, user_id: userId }).lean();
    if (!event) return null;

    const now = new Date();
    const target = new Date(event.target_at);
    const diff = target - now;

    if (diff <= 0) {
      // Event has passed
      return {
        event: {
          id: event._id,
          title: event.title,
          target_at: event.target_at,
        },
        is_passed: true,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        total_seconds: 0,
      };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return {
      event: {
        id: event._id,
        title: event.title,
        target_at: event.target_at,
      },
      is_passed: false,
      days,
      hours,
      minutes,
      seconds,
      total_seconds: Math.floor(diff / 1000),
    };
  },

  // Get all events with countdown
  getAllWithCountdown: async (userId, filters = {}) => {
    const events = await EventModel.findAll(userId, filters);
    const eventsWithCountdown = await Promise.all(
      events.map(async (event) => {
        const countdown = await EventModel.getCountdown(event.id, userId);
        return {
          ...event,
          countdown,
        };
      })
    );
    return eventsWithCountdown;
  },
};
