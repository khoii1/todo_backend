import mongoose from "../config/db.js";

const tagSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Compound index for unique tag names per user
tagSchema.index({ user_id: 1, name: 1 }, { unique: true });

const Tag = mongoose.model("Tag", tagSchema);

export const TagModel = {
  // Get all tags for a user
  findAll: async (userId) => {
    const tags = await Tag.find({ user_id: userId }).sort({ name: 1 }).lean();
    return tags.map((tag) => ({
      ...tag,
      id: tag._id,
    }));
  },

  // Get single tag by ID
  findById: async (id, userId) => {
    const tag = await Tag.findOne({ _id: id, user_id: userId }).lean();
    if (!tag) return null;
    return {
      ...tag,
      id: tag._id,
    };
  },

  // Find tag by name
  findByName: async (name, userId) => {
    return await Tag.findOne({ name: name.trim(), user_id: userId });
  },

  // Create new tag
  create: async (userId, { name }) => {
    const tag = await Tag.findOneAndUpdate(
      { user_id: userId, name: name.trim() },
      { user_id: userId, name: name.trim() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();
    return {
      ...tag,
      id: tag._id,
    };
  },

  // Update tag
  update: async (id, userId, { name }) => {
    const tag = await Tag.findOneAndUpdate(
      { _id: id, user_id: userId },
      { name: name.trim() },
      { new: true }
    ).lean();
    if (!tag) return null;
    return {
      ...tag,
      id: tag._id,
    };
  },

  // Delete tag
  delete: async (id, userId) => {
    const result = await Tag.findOneAndDelete({ _id: id, user_id: userId });
    return result ? { id: result._id } : null;
  },
};
