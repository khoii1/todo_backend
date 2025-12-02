import mongoose from "../config/db.js";

const budgetSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    period_start: {
      type: Date,
      required: true,
    },
    period_end: {
      type: Date,
      required: true,
    },
    limit_amount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Compound index for unique budget per category and period
budgetSchema.index(
  { user_id: 1, category_id: 1, period_start: 1, period_end: 1 },
  { unique: true }
);

const Budget = mongoose.model("Budget", budgetSchema);

export const BudgetModel = {
  // Get all budgets for a user
  findAll: async (userId, filters = {}) => {
    const query = { user_id: userId };

    if (filters.category_id) {
      query.category_id = mongoose.Types.ObjectId.isValid(filters.category_id)
        ? new mongoose.Types.ObjectId(filters.category_id)
        : filters.category_id;
    }

    // Filter by active budgets (current date within period)
    if (filters.active_only) {
      const now = new Date();
      query.period_start = { $lte: now };
      query.period_end = { $gte: now };
    }

    const budgets = await Budget.find(query)
      .populate("category_id", "name icon color type")
      .sort({ period_start: -1 })
      .lean();

    return budgets.map((budget) => {
      const result = {
        id: budget._id ? budget._id.toString() : null,
        category_id: budget.category_id
          ? budget.category_id._id
            ? budget.category_id._id.toString()
            : budget.category_id.toString()
          : null,
        period_start: budget.period_start
          ? budget.period_start instanceof Date
            ? budget.period_start.toISOString()
            : new Date(budget.period_start).toISOString()
          : null,
        period_end: budget.period_end
          ? budget.period_end instanceof Date
            ? budget.period_end.toISOString()
            : new Date(budget.period_end).toISOString()
          : null,
        limit_amount: budget.limit_amount || 0,
        created_at: budget.created_at
          ? budget.created_at instanceof Date
            ? budget.created_at.toISOString()
            : new Date(budget.created_at).toISOString()
          : null,
        updated_at: budget.updated_at
          ? budget.updated_at instanceof Date
            ? budget.updated_at.toISOString()
            : new Date(budget.updated_at).toISOString()
          : null,
        category: null,
      };

      // Handle category - check if it's populated
      if (budget.category_id) {
        if (
          typeof budget.category_id === "object" &&
          !budget.category_id._bsontype &&
          budget.category_id.name !== undefined &&
          budget.category_id.type !== undefined
        ) {
          // Category is populated - ensure all required fields are present
          const categoryId = budget.category_id._id
            ? budget.category_id._id.toString()
            : null;
          const categoryName = budget.category_id.name || null;
          const categoryType = budget.category_id.type || null;

          // Only set category if all required fields are present
          if (categoryId && categoryName && categoryType) {
            result.category = {
              id: categoryId,
              name: categoryName,
              icon: budget.category_id.icon || null,
              color: budget.category_id.color || null,
              type: categoryType,
            };
          } else {
            result.category = null;
          }
        } else {
          result.category = null;
        }
      }

      return result;
    });
  },

  // Find existing budget by user, category, and period
  findExisting: async (userId, categoryId, periodStart, periodEnd) => {
    // Convert dates and normalize to start of day for comparison
    const startDate = new Date(periodStart);
    startDate.setUTCHours(0, 0, 0, 0);

    const endDate = new Date(periodEnd);
    endDate.setUTCHours(23, 59, 59, 999);

    // Find budget with exact match on user, category, and period dates
    const budget = await Budget.findOne({
      user_id: userId,
      category_id: categoryId,
      period_start: startDate,
      period_end: endDate,
    }).lean();

    if (!budget) return null;

    return await BudgetModel.findById(budget._id, userId);
  },

  // Get single budget by ID
  findById: async (id, userId) => {
    const budget = await Budget.findOne({
      _id: id,
      user_id: userId,
    })
      .populate("category_id", "name icon color type")
      .lean();

    if (!budget) return null;

    const result = {
      id: budget._id ? budget._id.toString() : null,
      category_id: budget.category_id
        ? budget.category_id._id
          ? budget.category_id._id.toString()
          : budget.category_id.toString()
        : null,
      period_start: budget.period_start
        ? budget.period_start instanceof Date
          ? budget.period_start.toISOString()
          : new Date(budget.period_start).toISOString()
        : null,
      period_end: budget.period_end
        ? budget.period_end instanceof Date
          ? budget.period_end.toISOString()
          : new Date(budget.period_end).toISOString()
        : null,
      limit_amount: budget.limit_amount || 0,
      created_at: budget.created_at
        ? budget.created_at instanceof Date
          ? budget.created_at.toISOString()
          : new Date(budget.created_at).toISOString()
        : null,
      updated_at: budget.updated_at
        ? budget.updated_at instanceof Date
          ? budget.updated_at.toISOString()
          : new Date(budget.updated_at).toISOString()
        : null,
      category: null,
    };

    // Handle category - check if it's populated
    if (budget.category_id) {
      if (
        typeof budget.category_id === "object" &&
        !budget.category_id._bsontype &&
        budget.category_id.name !== undefined
      ) {
        // Category is populated
        result.category = {
          id: budget.category_id._id ? budget.category_id._id.toString() : null,
          name: budget.category_id.name || null,
          icon: budget.category_id.icon || null,
          color: budget.category_id.color || null,
          type: budget.category_id.type || null,
        };
      } else {
        result.category = null;
      }
    }

    return result;
  },

  // Create new budget
  create: async (
    userId,
    { category_id, period_start, period_end, limit_amount }
  ) => {
    // Normalize dates to start/end of day for consistency
    const startDate = new Date(period_start);
    startDate.setUTCHours(0, 0, 0, 0);

    const endDate = new Date(period_end);
    endDate.setUTCHours(23, 59, 59, 999);

    const budget = new Budget({
      user_id: userId,
      category_id,
      period_start: startDate,
      period_end: endDate,
      limit_amount: parseFloat(limit_amount),
    });

    await budget.save();
    return await BudgetModel.findById(budget._id, userId);
  },

  // Update budget
  update: async (id, userId, { period_start, period_end, limit_amount }) => {
    const updateData = {};

    if (period_start !== undefined)
      updateData.period_start = new Date(period_start);
    if (period_end !== undefined) updateData.period_end = new Date(period_end);
    if (limit_amount !== undefined)
      updateData.limit_amount = parseFloat(limit_amount);

    const budget = await Budget.findOneAndUpdate(
      { _id: id, user_id: userId },
      updateData,
      { new: true }
    );

    if (!budget) return null;

    return await BudgetModel.findById(id, userId);
  },

  // Delete budget
  delete: async (id, userId) => {
    const result = await Budget.findOneAndDelete({ _id: id, user_id: userId });
    return result ? { id: result._id } : null;
  },

  // Check budget status (spent amount and percentage)
  getBudgetStatus: async (budgetId, userId) => {
    const budget = await Budget.findOne({ _id: budgetId, user_id: userId })
      .populate("category_id")
      .lean();

    if (!budget) return null;

    // Calculate spent amount in this period
    const categoryId = budget.category_id._id || budget.category_id;
    const spent = await mongoose.model("Transaction").aggregate([
      {
        $match: {
          user_id: new mongoose.Types.ObjectId(userId),
          category_id: new mongoose.Types.ObjectId(categoryId),
          type: "expense",
          occurred_at: {
            $gte: budget.period_start,
            $lte: budget.period_end,
          },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    const spentAmount = spent.length > 0 ? spent[0].total : 0;
    const percentage = (spentAmount / budget.limit_amount) * 100;
    const remaining = budget.limit_amount - spentAmount;
    const isExceeded = spentAmount > budget.limit_amount;

    return {
      budget: {
        id: budget._id,
        limit_amount: budget.limit_amount,
        period_start: budget.period_start,
        period_end: budget.period_end,
      },
      spent: spentAmount,
      remaining: remaining,
      percentage: Math.round(percentage * 100) / 100,
      is_exceeded: isExceeded,
    };
  },

  // Get all budgets with status
  getAllBudgetsWithStatus: async (userId) => {
    // Get all budgets, not just active ones
    const budgets = await BudgetModel.findAll(userId, {});
    const budgetsWithStatus = await Promise.all(
      budgets.map(async (budget) => {
        const status = await BudgetModel.getBudgetStatus(budget.id, userId);
        return {
          ...budget,
          status,
        };
      })
    );
    return budgetsWithStatus;
  },
};
