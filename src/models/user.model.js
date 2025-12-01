import mongoose from "../config/db.js";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password_hash: {
      type: String,
      required: true,
    },
    full_name: {
      type: String,
      trim: true,
    },
    fcm_tokens: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

const User = mongoose.model("User", userSchema);

export const UserModel = {
  findByEmail: async (email) => {
    return await User.findOne({ email: email.toLowerCase() });
  },
  create: async ({ email, password_hash, full_name }) => {
    const user = new User({
      email: email.toLowerCase(),
      password_hash,
      full_name,
    });
    await user.save();
    return {
      id: user._id.toString(),
      email: user.email,
      full_name: user.full_name,
      created_at: user.created_at,
    };
  },
  findById: async (id) => {
    return await User.findById(id);
  },
};
