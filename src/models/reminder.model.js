import mongoose from "../config/db.js";

const reminderSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    entity_type: {
      type: String,
      required: true,
      enum: ["task", "event"],
    },
    entity_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    remind_at: {
      type: Date,
      required: true,
      index: true,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Indexes
reminderSchema.index({ user_id: 1, remind_at: 1 });
reminderSchema.index({ user_id: 1, is_active: 1, remind_at: 1 });

const Reminder = mongoose.model("Reminder", reminderSchema);

export const ReminderModel = {
  // Get all reminders for a user
  findAll: async (userId, filters = {}) => {
    const query = { user_id: userId };

    if (filters.entity_type) {
      query.entity_type = filters.entity_type;
    }

    if (filters.is_active !== undefined) {
      query.is_active = filters.is_active;
    }

    const reminders = await Reminder.find(query).sort({ remind_at: 1 }).lean();
    return reminders.map((reminder) => ({
      ...reminder,
      id: reminder._id,
    }));
  },

  // Get single reminder by ID
  findById: async (id, userId) => {
    const reminder = await Reminder.findOne({ _id: id, user_id: userId }).lean();
    if (!reminder) return null;
    return {
      ...reminder,
      id: reminder._id,
    };
  },

  // Create new reminder
  create: async (userId, { entity_type, entity_id, remind_at }) => {
    const reminder = new Reminder({
      user_id: userId,
      entity_type,
      entity_id,
      remind_at: new Date(remind_at),
    });

    await reminder.save();
    const reminderObj = reminder.toObject();
    return {
      ...reminderObj,
      id: reminderObj._id,
    };
  },

  // Update reminder
  update: async (id, userId, { remind_at, is_active }) => {
    const updateData = {};

    if (remind_at !== undefined) {
      updateData.remind_at = new Date(remind_at);
    }
    if (is_active !== undefined) {
      updateData.is_active = is_active;
    }

    if (Object.keys(updateData).length === 0) {
      return await ReminderModel.findById(id, userId);
    }

    const reminder = await Reminder.findOneAndUpdate(
      { _id: id, user_id: userId },
      updateData,
      { new: true }
    ).lean();
    if (!reminder) return null;
    return {
      ...reminder,
      id: reminder._id,
    };
  },

  // Delete reminder
  delete: async (id, userId) => {
    const result = await Reminder.findOneAndDelete({ _id: id, user_id: userId });
    return result ? { id: result._id } : null;
  },

  // Get upcoming reminders
  getUpcoming: async (userId, limit = 10) => {
    const reminders = await Reminder.find({
      user_id: userId,
      is_active: true,
      remind_at: { $gt: new Date() },
    })
      .sort({ remind_at: 1 })
      .limit(limit)
      .lean();
    return reminders.map((reminder) => ({
      ...reminder,
      id: reminder._id,
    }));
  },
};
