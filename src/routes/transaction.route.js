import express from "express";
import {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getStatistics,
  getStatisticsByCategory,
} from "../controllers/transaction.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import Joi from "joi";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

const createTransactionSchema = Joi.object({
  body: Joi.object({
    category_id: Joi.string().optional(),
    type: Joi.string().valid("income", "expense").required(),
    amount: Joi.number().positive().required(),
    note: Joi.string().allow("").optional(),
    occurred_at: Joi.date().iso().optional(),
  }),
});

const updateTransactionSchema = Joi.object({
  body: Joi.object({
    category_id: Joi.string().allow(null).optional(),
    type: Joi.string().valid("income", "expense").optional(),
    amount: Joi.number().positive().optional(),
    note: Joi.string().allow("").optional(),
    occurred_at: Joi.date().iso().optional(),
  }),
});

router.get("/", getAllTransactions);
router.get("/statistics", getStatistics);
router.get("/statistics/by-category", getStatisticsByCategory);
router.get("/:id", getTransactionById);
router.post("/", validate(createTransactionSchema), createTransaction);
router.put("/:id", validate(updateTransactionSchema), updateTransaction);
router.delete("/:id", deleteTransaction);

export default router;

