import { ExpenseCategoryModel } from "../models/expense-category.model.js";
import { ok, created, badRequest, notFound } from "../utils/http.js";

// Default categories for Vietnamese users - only the most common ones
const defaultCategories = {
  expense: [
    { name: "Ăn uống", icon: "restaurant", color: "#FF6B6B" },
    { name: "Mua sắm", icon: "shopping_bag", color: "#4ECDC4" },
    { name: "Giao thông", icon: "directions_car", color: "#45B7D1" },
    { name: "Hóa đơn", icon: "receipt", color: "#BB8FCE" },
    { name: "Khác", icon: "more_horiz", color: "#95A5A6" },
  ],
  income: [
    { name: "Lương", icon: "account_balance_wallet", color: "#2ECC71" },
    { name: "Thưởng", icon: "card_giftcard", color: "#F39C12" },
    { name: "Đầu tư", icon: "trending_up", color: "#3498DB" },
    { name: "Kinh doanh", icon: "store", color: "#9B59B6" },
    { name: "Khác", icon: "more_horiz", color: "#95A5A6" },
  ],
};

export const getAllCategories = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const type = req.query.type || null; // 'income' or 'expense'
    let categories = await ExpenseCategoryModel.findAll(userId, type);

    // If user has no categories, create default ones
    if (categories.length === 0) {
      if (type) {
        // Create only categories of the requested type
        const categoriesToCreate = defaultCategories[type] || [];
        for (const category of categoriesToCreate) {
          await ExpenseCategoryModel.create(userId, {
            name: category.name,
            type: type,
            icon: category.icon,
            color: category.color,
          });
        }
      } else {
        // Create all default categories (both expense and income)
        for (const category of defaultCategories.expense) {
          await ExpenseCategoryModel.create(userId, {
            name: category.name,
            type: "expense",
            icon: category.icon,
            color: category.color,
          });
        }
        for (const category of defaultCategories.income) {
          await ExpenseCategoryModel.create(userId, {
            name: category.name,
            type: "income",
            icon: category.icon,
            color: category.color,
          });
        }
      }

      // Reload categories after creating defaults
      categories = await ExpenseCategoryModel.findAll(userId, type);
    }

    return ok(res, categories);
  } catch (error) {
    next(error);
  }
};

export const getCategoryById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const category = await ExpenseCategoryModel.findById(id, userId);
    if (!category) {
      return notFound(res, "Category not found");
    }

    return ok(res, category);
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { name, type, icon, color } = req.body;

    if (!name || name.trim() === "") {
      return badRequest(res, "Category name is required");
    }

    if (!type || !["income", "expense"].includes(type)) {
      return badRequest(res, "Type must be 'income' or 'expense'");
    }

    const category = await ExpenseCategoryModel.create(userId, {
      name: name.trim(),
      type,
      icon: icon || null,
      color: color || null,
    });

    return created(res, category);
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { name, icon, color } = req.body;

    if (name !== undefined && name.trim() === "") {
      return badRequest(res, "Category name cannot be empty");
    }

    const category = await ExpenseCategoryModel.update(id, userId, {
      name: name?.trim(),
      icon,
      color,
    });

    if (!category) {
      return notFound(res, "Category not found");
    }

    return ok(res, category);
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const category = await ExpenseCategoryModel.delete(id, userId);
    if (!category) {
      return notFound(res, "Category not found");
    }

    return ok(res, { message: "Category deleted successfully" });
  } catch (error) {
    next(error);
  }
};
