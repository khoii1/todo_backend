import express from "express";
import {
  getAllTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
  toggleComplete,
} from "../controllers/todo.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import Joi from "joi";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

const createTodoSchema = Joi.object({
  body: Joi.object({
    title: Joi.string().required(),
    note: Joi.string().allow("").optional(),
    priority: Joi.number().integer().min(0).max(2).optional(),
    due_date: Joi.date().iso().optional(),
    tag_ids: Joi.array().items(Joi.number().integer()).optional(),
  }),
});

const updateTodoSchema = Joi.object({
  body: Joi.object({
    title: Joi.string().optional(),
    note: Joi.string().allow("").optional(),
    priority: Joi.number().integer().min(0).max(2).optional(),
    due_date: Joi.date().iso().allow(null).optional(),
    is_completed: Joi.boolean().optional(),
    tag_ids: Joi.array().items(Joi.number().integer()).optional(),
  }),
});

router.get("/", getAllTodos);
router.get("/:id", getTodoById);
router.post("/", validate(createTodoSchema), createTodo);
router.put("/:id", validate(updateTodoSchema), updateTodo);
router.patch("/:id/toggle", toggleComplete);
router.delete("/:id", deleteTodo);

export default router;

