import { verifyToken } from "../utils/jwt.js";
import { unauthorized } from "../utils/http.js";

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return unauthorized(res, "Missing token");
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    return unauthorized(res, "Invalid token");
  }
}
