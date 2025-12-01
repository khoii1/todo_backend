import mongoose from "../config/db.js";
import { TodoModel } from "../models/todo.model.js";
import {
  ok,
  created,
  badRequest,
  notFound,
  serverError,
} from "../utils/http.js";

export const getAllTodos = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const filters = {
      is_completed:
        req.query.is_completed !== undefined
          ? req.query.is_completed === "true"
          : undefined,
      tag_id: req.query.tag_id || undefined,
      date_from: req.query.date_from || undefined,
      date_to: req.query.date_to || undefined,
      priority:
        req.query.priority !== undefined
          ? parseInt(req.query.priority)
          : undefined,
    };

    const todos = await TodoModel.findAll(userId, filters);
    return ok(res, todos);
  } catch (error) {
    next(error);
  }
};

export const getTodoById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const todo = await TodoModel.findById(id, userId);
    if (!todo) {
      return notFound(res, "Todo not found");
    }

    return ok(res, todo);
  } catch (error) {
    next(error);
  }
};

export const createTodo = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { title, note, priority, due_date, tag_ids } = req.body;

    if (!title || title.trim() === "") {
      return badRequest(res, "Title is required");
    }

    const todo = await TodoModel.create(userId, {
      title: title.trim(),
      note: note?.trim() || null,
      priority: priority !== undefined ? parseInt(priority) : 1,
      due_date: due_date || null,
      tag_ids: tag_ids || [],
    });

    return created(res, todo);
  } catch (error) {
    next(error);
  }
};

export const updateTodo = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { title, note, priority, due_date, is_completed, tag_ids } = req.body;

    const todo = await TodoModel.update(id, userId, {
      title: title?.trim(),
      note: note !== undefined ? note?.trim() || null : undefined,
      priority: priority !== undefined ? parseInt(priority) : undefined,
      due_date: due_date !== undefined ? due_date || null : undefined,
      is_completed: is_completed !== undefined ? is_completed : undefined,
      tag_ids: tag_ids !== undefined ? tag_ids : undefined,
    });

    if (!todo) {
      return notFound(res, "Todo not found");
    }

    return ok(res, todo);
  } catch (error) {
    next(error);
  }
};

export const deleteTodo = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const todo = await TodoModel.delete(id, userId);
    if (!todo) {
      return notFound(res, "Todo not found");
    }

    return ok(res, { message: "Todo deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const toggleComplete = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const todo = await TodoModel.findById(id, userId);
    if (!todo) {
      return notFound(res, "Todo not found");
    }

    const updatedTodo = await TodoModel.update(id, userId, {
      is_completed: !todo.is_completed,
    });

    return ok(res, updatedTodo);
  } catch (error) {
    next(error);
  }
};
