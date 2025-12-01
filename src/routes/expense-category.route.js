import express from "express";
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/expense-category.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import Joi from "joi";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

const createCategorySchema = Joi.object({
  body: Joi.object({
    name: Joi.string().required(),
    type: Joi.string().valid("income", "expense").required(),
    icon: Joi.string().optional(),
    color: Joi.string().optional(),
  }),
});

const updateCategorySchema = Joi.object({
  body: Joi.object({
    name: Joi.string().optional(),
    icon: Joi.string().optional(),
    color: Joi.string().optional(),
  }),
});

router.get("/", getAllCategories);
router.get("/:id", getCategoryById);
router.post("/", validate(createCategorySchema), createCategory);
router.put("/:id", validate(updateCategorySchema), updateCategory);
router.delete("/:id", deleteCategory);

export default router;

