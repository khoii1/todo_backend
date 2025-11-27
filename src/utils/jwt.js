import jwt from "jsonwebtoken";
export const signToken = (payload, exp = process.env.JWT_EXPIRES) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: exp });
export const verifyToken = (t) => jwt.verify(t, process.env.JWT_SECRET);
