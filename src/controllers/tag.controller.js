import { TagModel } from "../models/tag.model.js";
import { ok, created, badRequest, notFound } from "../utils/http.js";

export const getAllTags = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const tags = await TagModel.findAll(userId);
    return ok(res, tags);
  } catch (error) {
    next(error);
  }
};

export const getTagById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const tag = await TagModel.findById(id, userId);
    if (!tag) {
      return notFound(res, "Tag not found");
    }

    return ok(res, tag);
  } catch (error) {
    next(error);
  }
};

export const createTag = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { name } = req.body;

    if (!name || name.trim() === "") {
      return badRequest(res, "Tag name is required");
    }

    const tag = await TagModel.create(userId, {
      name: name.trim(),
    });

    return created(res, tag);
  } catch (error) {
    next(error);
  }
};

export const updateTag = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { name } = req.body;

    if (!name || name.trim() === "") {
      return badRequest(res, "Tag name is required");
    }

    const tag = await TagModel.update(id, userId, {
      name: name.trim(),
    });

    if (!tag) {
      return notFound(res, "Tag not found");
    }

    return ok(res, tag);
  } catch (error) {
    next(error);
  }
};

export const deleteTag = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const tag = await TagModel.delete(id, userId);
    if (!tag) {
      return notFound(res, "Tag not found");
    }

    return ok(res, { message: "Tag deleted successfully" });
  } catch (error) {
    next(error);
  }
};

