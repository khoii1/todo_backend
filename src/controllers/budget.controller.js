import { BudgetModel } from "../models/budget.model.js";
import { ok, created, badRequest, notFound } from "../utils/http.js";

export const getAllBudgets = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const filters = {
      category_id: req.query.category_id || undefined,
      active_only: req.query.active_only === "true",
    };

    const budgets = await BudgetModel.findAll(userId, filters);
    return ok(res, budgets);
  } catch (error) {
    next(error);
  }
};

export const getBudgetById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const budget = await BudgetModel.findById(id, userId);
    if (!budget) {
      return notFound(res, "Budget not found");
    }

    return ok(res, budget);
  } catch (error) {
    next(error);
  }
};

export const createBudget = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { category_id, period_start, period_end, limit_amount } = req.body;

    if (!category_id) {
      return badRequest(res, "Category ID is required");
    }

    if (!period_start || !period_end) {
      return badRequest(res, "Period start and end dates are required");
    }

    if (!limit_amount || limit_amount <= 0) {
      return badRequest(res, "Limit amount must be greater than 0");
    }

    const startDate = new Date(period_start);
    const endDate = new Date(period_end);

    if (startDate >= endDate) {
      return badRequest(res, "Period start must be before period end");
    }

    // Check if budget already exists for this user, category, and period
    const existingBudget = await BudgetModel.findExisting(
      userId,
      category_id,
      period_start,
      period_end
    );

    if (existingBudget) {
      // Update existing budget instead of creating new one
      const updatedBudget = await BudgetModel.update(
        existingBudget.id,
        userId,
        {
          limit_amount,
        }
      );

      if (!updatedBudget) {
        return badRequest(res, "Failed to update existing budget");
      }

      return ok(res, updatedBudget);
    }

    const budget = await BudgetModel.create(userId, {
      category_id,
      period_start,
      period_end,
      limit_amount,
    });

    return created(res, budget);
  } catch (error) {
    // Handle duplicate key error gracefully
    if (error.code === 11000) {
      return badRequest(
        res,
        "Budget already exists for this category and period. Please update the existing budget instead."
      );
    }
    next(error);
  }
};

export const updateBudget = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { period_start, period_end, limit_amount } = req.body;

    if (limit_amount !== undefined && limit_amount <= 0) {
      return badRequest(res, "Limit amount must be greater than 0");
    }

    if (period_start && period_end) {
      const startDate = new Date(period_start);
      const endDate = new Date(period_end);
      if (startDate >= endDate) {
        return badRequest(res, "Period start must be before period end");
      }
    }

    const budget = await BudgetModel.update(id, userId, {
      period_start,
      period_end,
      limit_amount,
    });

    if (!budget) {
      return notFound(res, "Budget not found");
    }

    return ok(res, budget);
  } catch (error) {
    next(error);
  }
};

export const deleteBudget = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const budget = await BudgetModel.delete(id, userId);
    if (!budget) {
      return notFound(res, "Budget not found");
    }

    return ok(res, { message: "Budget deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const getBudgetStatus = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const status = await BudgetModel.getBudgetStatus(id, userId);
    if (!status) {
      return notFound(res, "Budget not found");
    }

    return ok(res, status);
  } catch (error) {
    next(error);
  }
};

export const getAllBudgetsWithStatus = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const budgets = await BudgetModel.getAllBudgetsWithStatus(userId);
    return ok(res, budgets);
  } catch (error) {
    console.error("getAllBudgetsWithStatus - error:", error);
    next(error);
  }
};
