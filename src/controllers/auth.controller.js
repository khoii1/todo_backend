import bcrypt from "bcryptjs";
import { UserModel } from "../models/user.model.js";
import { signToken } from "../utils/jwt.js";
import { ok, created, badRequest, unauthorized } from "../utils/http.js";

export const register = async (req, res, next) => {
  try {
    const { email, password, full_name } = req.body;

    // Check if user exists
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      return badRequest(res, "Email already exists");
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    // Create user
    const user = await UserModel.create({
      email,
      password_hash,
      full_name: full_name || null,
    });

    // Generate token
    const token = signToken({ id: user.id.toString(), email: user.email });

    return created(res, {
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return unauthorized(res, "Invalid email or password");
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return unauthorized(res, "Invalid email or password");
    }

    // Generate token
    const token = signToken({ id: user._id.toString(), email: user.email });

    return ok(res, {
      user: {
        id: user._id,
        email: user.email,
        full_name: user.full_name,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await UserModel.findByEmail(req.user.email);
    if (!user) {
      return unauthorized(res, "User not found");
    }

    return ok(res, {
      id: user._id,
      email: user.email,
      full_name: user.full_name,
      created_at: user.created_at,
    });
  } catch (error) {
    next(error);
  }
};

