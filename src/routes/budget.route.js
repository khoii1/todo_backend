import express from "express";
import {
  getAllBudgets,
  getBudgetById,
  createBudget,
  updateBudget,
  deleteBudget,
  getBudgetStatus,
  getAllBudgetsWithStatus,
} from "../controllers/budget.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import Joi from "joi";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

const createBudgetSchema = Joi.object({
  body: Joi.object({
    category_id: Joi.string().required(),
    period_start: Joi.date().iso().required(),
    period_end: Joi.date().iso().required(),
    limit_amount: Joi.number().positive().required(),
  }),
});

const updateBudgetSchema = Joi.object({
  body: Joi.object({
    period_start: Joi.date().iso().optional(),
    period_end: Joi.date().iso().optional(),
    limit_amount: Joi.number().positive().optional(),
  }),
});

router.get("/", getAllBudgets);
router.get("/with-status", getAllBudgetsWithStatus);
router.get("/:id", getBudgetById);
router.get("/:id/status", getBudgetStatus);
router.post("/", validate(createBudgetSchema), createBudget);
router.put("/:id", validate(updateBudgetSchema), updateBudget);
router.delete("/:id", deleteBudget);

export default router;

