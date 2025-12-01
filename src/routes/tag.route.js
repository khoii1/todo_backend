import express from "express";
import {
  getAllTags,
  getTagById,
  createTag,
  updateTag,
  deleteTag,
} from "../controllers/tag.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import Joi from "joi";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

const createTagSchema = Joi.object({
  body: Joi.object({
    name: Joi.string().required(),
  }),
});

const updateTagSchema = Joi.object({
  body: Joi.object({
    name: Joi.string().required(),
  }),
});

router.get("/", getAllTags);
router.get("/:id", getTagById);
router.post("/", validate(createTagSchema), createTag);
router.put("/:id", validate(updateTagSchema), updateTag);
router.delete("/:id", deleteTag);

export default router;

