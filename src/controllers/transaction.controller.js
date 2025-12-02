import { TransactionModel } from "../models/transaction.model.js";
import { ok, created, badRequest, notFound } from "../utils/http.js";

export const getAllTransactions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const filters = {
      type: req.query.type || undefined, // 'income' or 'expense'
      category_id: req.query.category_id || undefined,
      date_from: req.query.date_from || undefined,
      date_to: req.query.date_to || undefined,
    };

    const transactions = await TransactionModel.findAll(userId, filters);
    return ok(res, transactions);
  } catch (error) {
    next(error);
  }
};

export const getTransactionById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const transaction = await TransactionModel.findById(id, userId);
    if (!transaction) {
      return notFound(res, "Transaction not found");
    }

    return ok(res, transaction);
  } catch (error) {
    next(error);
  }
};

export const createTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { category_id, type, amount, note, occurred_at } = req.body;

    if (!type || !["income", "expense"].includes(type)) {
      return badRequest(res, "Type must be 'income' or 'expense'");
    }

    if (!amount || amount <= 0) {
      return badRequest(res, "Amount must be greater than 0");
    }

    const transaction = await TransactionModel.create(userId, {
      category_id: category_id || null,
      type,
      amount,
      note: note || null,
      occurred_at: occurred_at || new Date(),
    });

    return created(res, transaction);
  } catch (error) {
    next(error);
  }
};

export const updateTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { category_id, type, amount, note, occurred_at } = req.body;

    if (type && !["income", "expense"].includes(type)) {
      return badRequest(res, "Type must be 'income' or 'expense'");
    }

    if (amount !== undefined && amount <= 0) {
      return badRequest(res, "Amount must be greater than 0");
    }

    const transaction = await TransactionModel.update(id, userId, {
      category_id,
      type,
      amount,
      note,
      occurred_at,
    });

    if (!transaction) {
      return notFound(res, "Transaction not found");
    }

    return ok(res, transaction);
  } catch (error) {
    next(error);
  }
};

export const deleteTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const transaction = await TransactionModel.delete(id, userId);
    if (!transaction) {
      return notFound(res, "Transaction not found");
    }

    return ok(res, { message: "Transaction deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const getStatistics = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const filters = {
      date_from: req.query.date_from || undefined,
      date_to: req.query.date_to || undefined,
    };

    const statistics = await TransactionModel.getStatistics(userId, filters);
    return ok(res, statistics);
  } catch (error) {
    console.error('getStatistics - error:', error);
    next(error);
  }
};

export const getStatisticsByCategory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const filters = {
      date_from: req.query.date_from || undefined,
      date_to: req.query.date_to || undefined,
    };

    const statistics = await TransactionModel.getStatisticsByCategory(userId, filters);
    return ok(res, statistics);
  } catch (error) {
    console.error('getStatisticsByCategory - error:', error);
    next(error);
  }
};

