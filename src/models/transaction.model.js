import mongoose from "../config/db.js";

const transactionSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ExpenseCategory",
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["income", "expense"],
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    note: {
      type: String,
      trim: true,
    },
    occurred_at: {
      type: Date,
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Indexes for better query performance
transactionSchema.index({ user_id: 1, occurred_at: -1 });
transactionSchema.index({ user_id: 1, type: 1, occurred_at: -1 });
transactionSchema.index({ user_id: 1, category_id: 1, occurred_at: -1 });

const Transaction = mongoose.model("Transaction", transactionSchema);

export const TransactionModel = {
  // Get all transactions for a user with optional filters
  findAll: async (userId, filters = {}) => {
    // Convert userId to ObjectId if it's a string
    const userIdObj = mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;
    
    const query = { user_id: userIdObj };

    if (filters.type) {
      query.type = filters.type;
    }

    if (filters.category_id) {
      query.category_id = mongoose.Types.ObjectId.isValid(filters.category_id)
        ? new mongoose.Types.ObjectId(filters.category_id)
        : filters.category_id;
    }

    // Filter by date range
    if (filters.date_from || filters.date_to) {
      query.occurred_at = {};
      if (filters.date_from) {
        query.occurred_at.$gte = new Date(filters.date_from);
      }
      if (filters.date_to) {
        query.occurred_at.$lte = new Date(filters.date_to);
      }
    }

    const transactions = await Transaction.find(query)
      .populate("category_id", "name icon color type")
      .sort({ occurred_at: -1 })
      .lean();

    return transactions
      .map((transaction) => {
        try {
          // Ensure id is always a string
          if (!transaction._id) {
            console.error("Transaction missing _id:", transaction);
            return null;
          }

          // Ensure type is valid
          if (
            !transaction.type ||
            !["income", "expense"].includes(transaction.type)
          ) {
            console.error("Transaction has invalid type:", transaction);
            return null;
          }

          // Ensure amount is valid
          if (
            transaction.amount === null ||
            transaction.amount === undefined ||
            isNaN(transaction.amount)
          ) {
            console.error("Transaction has invalid amount:", transaction);
            return null;
          }

          // Ensure occurred_at is valid
          if (!transaction.occurred_at) {
            console.error("Transaction missing occurred_at:", transaction);
            return null;
          }

          const result = {
            id: transaction._id.toString(),
            type: transaction.type,
            amount: Number(transaction.amount),
            note: transaction.note || null,
            occurred_at:
              transaction.occurred_at instanceof Date
                ? transaction.occurred_at.toISOString()
                : new Date(transaction.occurred_at).toISOString(),
            created_at: transaction.created_at
              ? transaction.created_at instanceof Date
                ? transaction.created_at.toISOString()
                : new Date(transaction.created_at).toISOString()
              : null,
            updated_at: transaction.updated_at
              ? transaction.updated_at instanceof Date
                ? transaction.updated_at.toISOString()
                : new Date(transaction.updated_at).toISOString()
              : null,
            category: null,
          };

          // Handle category - check if it's populated (has name property) or just an ObjectId
          if (transaction.category_id && transaction.category_id !== null) {
            // Check if it's a populated object (has name property)
            if (
              typeof transaction.category_id === "object" &&
              !transaction.category_id._bsontype && // Not a raw ObjectId
              transaction.category_id.name !== undefined
            ) {
              // Category is populated
              result.category = {
                id: transaction.category_id._id
                  ? transaction.category_id._id.toString()
                  : null,
                name: transaction.category_id.name || null,
                icon: transaction.category_id.icon || null,
                color: transaction.category_id.color || null,
                type: transaction.category_id.type || null,
              };
            } else {
              // Category is just an ObjectId (not populated or doesn't exist)
              result.category = null;
            }
          } else {
            result.category = null;
          }

          return result;
        } catch (error) {
          console.error("Error processing transaction:", error, transaction);
          return null;
        }
      })
      .filter((transaction) => transaction !== null); // Filter out any null transactions
  },

  // Get single transaction by ID
  findById: async (id, userId) => {
    const transaction = await Transaction.findOne({
      _id: id,
      user_id: userId,
    })
      .populate("category_id", "name icon color type")
      .lean();

    if (!transaction) return null;

    try {
      // Ensure id is always a string
      if (!transaction._id) {
        console.error("Transaction missing _id:", transaction);
        return null;
      }

      // Ensure type is valid
      if (
        !transaction.type ||
        !["income", "expense"].includes(transaction.type)
      ) {
        console.error("Transaction has invalid type:", transaction);
        return null;
      }

      // Ensure amount is valid
      if (
        transaction.amount === null ||
        transaction.amount === undefined ||
        isNaN(transaction.amount)
      ) {
        console.error("Transaction has invalid amount:", transaction);
        return null;
      }

      // Ensure occurred_at is valid
      if (!transaction.occurred_at) {
        console.error("Transaction missing occurred_at:", transaction);
        return null;
      }

      const result = {
        id: transaction._id.toString(),
        type: transaction.type,
        amount: Number(transaction.amount),
        note: transaction.note || null,
        occurred_at:
          transaction.occurred_at instanceof Date
            ? transaction.occurred_at.toISOString()
            : new Date(transaction.occurred_at).toISOString(),
        created_at: transaction.created_at
          ? transaction.created_at instanceof Date
            ? transaction.created_at.toISOString()
            : new Date(transaction.created_at).toISOString()
          : null,
        updated_at: transaction.updated_at
          ? transaction.updated_at instanceof Date
            ? transaction.updated_at.toISOString()
            : new Date(transaction.updated_at).toISOString()
          : null,
        category: null,
      };

      // Handle category - check if it's populated (has name property) or just an ObjectId
      if (transaction.category_id) {
        if (
          typeof transaction.category_id === "object" &&
          transaction.category_id.name
        ) {
          // Category is populated
          result.category = {
            id: transaction.category_id._id
              ? transaction.category_id._id.toString()
              : null,
            name: transaction.category_id.name || null,
            icon: transaction.category_id.icon || null,
            color: transaction.category_id.color || null,
            type: transaction.category_id.type || null,
          };
        } else {
          // Category is just an ObjectId (not populated or doesn't exist)
          result.category = null;
        }
      }

      return result;
    } catch (error) {
      console.error("Error processing transaction:", error, transaction);
      return null;
    }
  },

  // Create new transaction
  create: async (userId, { category_id, type, amount, note, occurred_at }) => {
    const transaction = new Transaction({
      user_id: userId,
      category_id: category_id || null,
      type,
      amount: parseFloat(amount),
      note: note?.trim() || null,
      occurred_at: occurred_at ? new Date(occurred_at) : new Date(),
    });

    await transaction.save();
    return await TransactionModel.findById(transaction._id, userId);
  },

  // Update transaction
  update: async (
    id,
    userId,
    { category_id, type, amount, note, occurred_at }
  ) => {
    const updateData = {};

    if (category_id !== undefined) {
      updateData.category_id = category_id || null;
    }
    if (type !== undefined) updateData.type = type;
    if (amount !== undefined) updateData.amount = parseFloat(amount);
    if (note !== undefined) updateData.note = note?.trim() || null;
    if (occurred_at !== undefined)
      updateData.occurred_at = new Date(occurred_at);

    const transaction = await Transaction.findOneAndUpdate(
      { _id: id, user_id: userId },
      updateData,
      { new: true }
    );

    if (!transaction) return null;

    return await TransactionModel.findById(id, userId);
  },

  // Delete transaction
  delete: async (id, userId) => {
    const result = await Transaction.findOneAndDelete({
      _id: id,
      user_id: userId,
    });
    return result ? { id: result._id } : null;
  },

  // Get statistics
  getStatistics: async (userId, filters = {}) => {
    // Convert userId to ObjectId if it's a string
    const userIdObj = mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;
    
    const matchQuery = { user_id: userIdObj };

    if (filters.date_from || filters.date_to) {
      matchQuery.occurred_at = {};
      if (filters.date_from) {
        const dateFrom = new Date(filters.date_from);
        dateFrom.setHours(0, 0, 0, 0);
        matchQuery.occurred_at.$gte = dateFrom;
      }
      if (filters.date_to) {
        const dateTo = new Date(filters.date_to);
        dateTo.setHours(23, 59, 59, 999);
        matchQuery.occurred_at.$lte = dateTo;
      }
    }

    const stats = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]);

    const income = stats.find((s) => s._id === "income") || {
      total: 0,
      count: 0,
    };
    const expense = stats.find((s) => s._id === "expense") || {
      total: 0,
      count: 0,
    };

    return {
      income: {
        total: income.total,
        count: income.count,
      },
      expense: {
        total: expense.total,
        count: expense.count,
      },
      balance: income.total - expense.total,
    };
  },

  // Get statistics by category
  getStatisticsByCategory: async (userId, filters = {}) => {
    // Convert userId to ObjectId if it's a string
    const userIdObj = mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;
    
    const matchQuery = { user_id: userIdObj, type: "expense" };

    if (filters.date_from || filters.date_to) {
      matchQuery.occurred_at = {};
      if (filters.date_from) {
        const dateFrom = new Date(filters.date_from);
        dateFrom.setHours(0, 0, 0, 0);
        matchQuery.occurred_at.$gte = dateFrom;
      }
      if (filters.date_to) {
        const dateTo = new Date(filters.date_to);
        dateTo.setHours(23, 59, 59, 999);
        matchQuery.occurred_at.$lte = dateTo;
      }
    }

    const stats = await Transaction.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: "$category_id",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    // Populate category names
    const categoryIds = stats.map((s) => s._id).filter((id) => id);
    const categories = await mongoose.model("ExpenseCategory").find({
      _id: { $in: categoryIds },
    });

    return stats.map((stat) => {
      const category = categories.find(
        (c) => c._id.toString() === stat._id?.toString()
      );
      return {
        category_id: stat._id,
        category_name: category?.name || "Uncategorized",
        total: stat.total,
        count: stat.count,
      };
    });
  },
};
