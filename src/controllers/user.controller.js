import { UserModel } from "../models/user.model.js";
import { ok, badRequest, notFound } from "../utils/http.js";

export const saveFCMToken = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { fcm_token } = req.body;

    if (!fcm_token) {
      return badRequest(res, "FCM token is required");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return notFound(res, "User not found");
    }

    // Thêm token nếu chưa có
    if (!user.fcm_tokens || !user.fcm_tokens.includes(fcm_token)) {
      if (!user.fcm_tokens) {
        user.fcm_tokens = [];
      }
      user.fcm_tokens.push(fcm_token);
      await user.save();
    }

    return ok(res, { message: "FCM token saved successfully" });
  } catch (error) {
    next(error);
  }
};

export const removeFCMToken = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { fcm_token } = req.body;

    if (!fcm_token) {
      return badRequest(res, "FCM token is required");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return notFound(res, "User not found");
    }

    if (user.fcm_tokens) {
      user.fcm_tokens = user.fcm_tokens.filter((token) => token !== fcm_token);
      await user.save();
    }

    return ok(res, { message: "FCM token removed successfully" });
  } catch (error) {
    next(error);
  }
};
