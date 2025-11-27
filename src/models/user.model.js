import { query } from "../config/db.js";

export const UserModel = {
  findByEmail: async (email) =>
    (await query("SELECT * FROM users WHERE email=$1", [email])).rows[0],
  create: async ({ email, password_hash, full_name }) =>
    (
      await query(
        `INSERT INTO users(email,password_hash,full_name) VALUES($1,$2,$3)
       RETURNING id, email, full_name, created_at`,
        [email, password_hash, full_name]
      )
    ).rows[0],
};
