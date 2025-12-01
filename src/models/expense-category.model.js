import mongoose from "../config/db.js";

const expenseCategorySchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["income", "expense"],
    },
    icon: {
      type: String,
      trim: true,
    },
    color: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Compound index for unique category names per user and type
expenseCategorySchema.index({ user_id: 1, name: 1, type: 1 }, { unique: true });

const ExpenseCategory = mongoose.model(
  "ExpenseCategory",
  expenseCategorySchema
);

export const ExpenseCategoryModel = {
  // Get all categories for a user
  findAll: async (userId, type = null) => {
    const query = { user_id: userId };
    if (type) {
      query.type = type;
    }
    const categories = await ExpenseCategory.find(query)
      .sort({ name: 1 })
      .lean();

    // Separate "Khác" from other categories and put it at the end
    const otherCategories = [];
    const khacCategory = [];

    categories.forEach((category) => {
      if (category.name === "Khác") {
        khacCategory.push(category);
      } else {
        otherCategories.push(category);
      }
    });

    // Combine: other categories first, then "Khác" at the end
    const sortedCategories = [...otherCategories, ...khacCategory];

    // Transform _id to id and serialize dates
    return sortedCategories.map((category) => {
      const result = {
        ...category,
        id: category._id.toString(),
      };

      // Convert Date objects to ISO strings
      if (category.created_at) {
        result.created_at =
          category.created_at instanceof Date
            ? category.created_at.toISOString()
            : new Date(category.created_at).toISOString();
      } else {
        result.created_at = null;
      }

      if (category.updated_at) {
        result.updated_at =
          category.updated_at instanceof Date
            ? category.updated_at.toISOString()
            : new Date(category.updated_at).toISOString();
      } else {
        result.updated_at = null;
      }

      return result;
    });
  },

  // Get single category by ID
  findById: async (id, userId) => {
    const category = await ExpenseCategory.findOne({
      _id: id,
      user_id: userId,
    }).lean();
    if (!category) return null;

    const result = {
      ...category,
      id: category._id.toString(),
    };

    // Convert Date objects to ISO strings
    if (category.created_at) {
      result.created_at =
        category.created_at instanceof Date
          ? category.created_at.toISOString()
          : new Date(category.created_at).toISOString();
    } else {
      result.created_at = null;
    }

    if (category.updated_at) {
      result.updated_at =
        category.updated_at instanceof Date
          ? category.updated_at.toISOString()
          : new Date(category.updated_at).toISOString();
    } else {
      result.updated_at = null;
    }

    return result;
  },

  // Find category by name and type
  findByName: async (name, type, userId) => {
    return await ExpenseCategory.findOne({
      name: name.trim(),
      type,
      user_id: userId,
    }).lean();
  },

  // Create new category
  create: async (userId, { name, type, icon, color }) => {
    const category = await ExpenseCategory.findOneAndUpdate(
      { user_id: userId, name: name.trim(), type },
      { user_id: userId, name: name.trim(), type, icon, color },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    const result = {
      ...category,
      id: category._id.toString(),
    };

    // Convert Date objects to ISO strings
    if (category.created_at) {
      result.created_at =
        category.created_at instanceof Date
          ? category.created_at.toISOString()
          : new Date(category.created_at).toISOString();
    } else {
      result.created_at = null;
    }

    if (category.updated_at) {
      result.updated_at =
        category.updated_at instanceof Date
          ? category.updated_at.toISOString()
          : new Date(category.updated_at).toISOString();
    } else {
      result.updated_at = null;
    }

    return result;
  },

  // Update category
  update: async (id, userId, { name, icon, color }) => {
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (icon !== undefined) updateData.icon = icon;
    if (color !== undefined) updateData.color = color;

    const category = await ExpenseCategory.findOneAndUpdate(
      { _id: id, user_id: userId },
      updateData,
      { new: true }
    ).lean();
    if (!category) return null;

    const result = {
      ...category,
      id: category._id.toString(),
    };

    // Convert Date objects to ISO strings
    if (category.created_at) {
      result.created_at =
        category.created_at instanceof Date
          ? category.created_at.toISOString()
          : new Date(category.created_at).toISOString();
    } else {
      result.created_at = null;
    }

    if (category.updated_at) {
      result.updated_at =
        category.updated_at instanceof Date
          ? category.updated_at.toISOString()
          : new Date(category.updated_at).toISOString();
    } else {
      result.updated_at = null;
    }

    return result;
  },

  // Delete category
  delete: async (id, userId) => {
    const result = await ExpenseCategory.findOneAndDelete({
      _id: id,
      user_id: userId,
    });
    return result ? { id: result._id } : null;
  },
};
