import mongoose from "../config/db.js";

const todoSchema = new mongoose.Schema(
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
    note: {
      type: String,
      trim: true,
    },
    is_completed: {
      type: Boolean,
      default: false,
    },
    priority: {
      type: Number,
      default: 1,
      min: 0,
      max: 2,
    },
    due_date: {
      type: Date,
    },
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tag",
      },
    ],
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Indexes for better query performance
todoSchema.index({ user_id: 1, created_at: -1 });
todoSchema.index({ user_id: 1, is_completed: 1 });
todoSchema.index({ user_id: 1, due_date: 1 });
todoSchema.index({ user_id: 1, tags: 1 });

const Todo = mongoose.model("Todo", todoSchema);

export const TodoModel = {
  // Get all todos for a user with optional filters
  findAll: async (userId, filters = {}) => {
    const query = { user_id: userId };

    // Filter by completion status
    if (filters.is_completed !== undefined) {
      query.is_completed = filters.is_completed;
    }

    // Filter by tag
    if (filters.tag_id) {
      query.tags = mongoose.Types.ObjectId.isValid(filters.tag_id)
        ? new mongoose.Types.ObjectId(filters.tag_id)
        : filters.tag_id;
    }

    // Filter by date range
    if (filters.date_from || filters.date_to) {
      query.due_date = {};
      if (filters.date_from) {
        query.due_date.$gte = new Date(filters.date_from);
      }
      if (filters.date_to) {
        query.due_date.$lte = new Date(filters.date_to);
      }
    }

    // Filter by priority
    if (filters.priority !== undefined) {
      query.priority = parseInt(filters.priority);
    }

    const todos = await Todo.find(query)
      .populate("tags", "name")
      .sort({ created_at: -1 })
      .lean();

    // Transform tags to match expected format
    return todos.map((todo) => {
      const result = {
        ...todo,
        id: todo._id.toString(),
        tags: todo.tags.map((tag) => ({
          id: tag._id ? tag._id.toString() : tag.toString(),
          name: tag.name || tag,
        })),
      };
      
      // Convert Date objects to ISO strings
      if (todo.due_date) {
        result.due_date = todo.due_date instanceof Date 
          ? todo.due_date.toISOString() 
          : new Date(todo.due_date).toISOString();
      } else {
        result.due_date = null;
      }
      
      if (todo.created_at) {
        result.created_at = todo.created_at instanceof Date 
          ? todo.created_at.toISOString() 
          : new Date(todo.created_at).toISOString();
      } else {
        result.created_at = null;
      }
      
      if (todo.updated_at) {
        result.updated_at = todo.updated_at instanceof Date 
          ? todo.updated_at.toISOString() 
          : new Date(todo.updated_at).toISOString();
      } else {
        result.updated_at = null;
      }
      
      return result;
    });
  },

  // Get single todo by ID
  findById: async (id, userId) => {
    const todo = await Todo.findOne({
      _id: id,
      user_id: userId,
    })
      .populate("tags", "name")
      .lean();

    if (!todo) return null;

    const result = {
      ...todo,
      id: todo._id.toString(),
      tags: todo.tags.map((tag) => ({
        id: tag._id ? tag._id.toString() : tag.toString(),
        name: tag.name || tag,
      })),
    };
    
    // Convert Date objects to ISO strings
    if (todo.due_date) {
      result.due_date = todo.due_date instanceof Date 
        ? todo.due_date.toISOString() 
        : new Date(todo.due_date).toISOString();
    } else {
      result.due_date = null;
    }
    
    if (todo.created_at) {
      result.created_at = todo.created_at instanceof Date 
        ? todo.created_at.toISOString() 
        : new Date(todo.created_at).toISOString();
    } else {
      result.created_at = null;
    }
    
    if (todo.updated_at) {
      result.updated_at = todo.updated_at instanceof Date 
        ? todo.updated_at.toISOString() 
        : new Date(todo.updated_at).toISOString();
    } else {
      result.updated_at = null;
    }
    
    return result;
  },

  // Create new todo
  create: async (userId, { title, note, priority, due_date, tag_ids }) => {
    // Convert tag_ids to ObjectIds if they are strings
    const tagObjectIds = (tag_ids || []).map((tagId) =>
      mongoose.Types.ObjectId.isValid(tagId)
        ? new mongoose.Types.ObjectId(tagId)
        : tagId
    );

    const todo = new Todo({
      user_id: userId,
      title: title.trim(),
      note: note?.trim() || null,
      priority: priority || 1,
      due_date: due_date ? new Date(due_date) : null,
      tags: tagObjectIds,
    });

    await todo.save();
    return await TodoModel.findById(todo._id, userId);
  },

  // Update todo
  update: async (id, userId, { title, note, priority, due_date, is_completed, tag_ids }) => {
    const updateData = {};

    if (title !== undefined) updateData.title = title.trim();
    if (note !== undefined) updateData.note = note?.trim() || null;
    if (priority !== undefined) updateData.priority = parseInt(priority);
    if (due_date !== undefined) updateData.due_date = due_date ? new Date(due_date) : null;
    if (is_completed !== undefined) updateData.is_completed = is_completed;
    if (tag_ids !== undefined) {
      updateData.tags = tag_ids.map((tagId) =>
        mongoose.Types.ObjectId.isValid(tagId)
          ? new mongoose.Types.ObjectId(tagId)
          : tagId
      );
    }

    const todo = await Todo.findOneAndUpdate(
      { _id: id, user_id: userId },
      updateData,
      { new: true }
    );

    if (!todo) return null;

    return await TodoModel.findById(id, userId);
  },

  // Delete todo
  delete: async (id, userId) => {
    const result = await Todo.findOneAndDelete({ _id: id, user_id: userId });
    return result ? { id: result._id } : null;
  },
};
