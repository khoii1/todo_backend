import { pool } from "../src/config/db.js";
import bcrypt from "bcryptjs";

(async () => {
  try {
    const hash = await bcrypt.hash("123456", 10);
    await pool.query(`
      INSERT INTO users (email, password_hash, full_name)
      VALUES ('demo@example.com','${hash}','Demo User')
      ON CONFLICT (email) DO NOTHING;

      INSERT INTO tags (user_id, name) VALUES (1,'Học tập') ON CONFLICT DO NOTHING;
      INSERT INTO tasks (user_id, title, priority) VALUES (1,'Viết báo cáo',2);
      INSERT INTO task_tags (task_id, tag_id) VALUES (1,1) ON CONFLICT DO NOTHING;

      INSERT INTO expense_categories (user_id, name, type) VALUES
      (1,'Lương','income'),
      (1,'Ăn uống','expense')
      ON CONFLICT DO NOTHING;

      INSERT INTO transactions (user_id, category_id, type, amount, occurred_at)
      VALUES (1,1,'income',15000000, NOW()), (1,2,'expense',120000, NOW());

      INSERT INTO budgets (user_id, category_id, period_start, period_end, limit_amount)
      VALUES (1,2, DATE_TRUNC('month', NOW())::date, (DATE_TRUNC('month', NOW()) + INTERVAL '1 month - 1 day')::date, 3000000)
      ON CONFLICT DO NOTHING;

      INSERT INTO events (user_id, title, target_at, repeat_rule)
      VALUES (1,'Sinh nhật mẹ', DATE_TRUNC('year', NOW()) + INTERVAL '1 month', 'yearly')
      ON CONFLICT DO NOTHING;

      INSERT INTO reminders (user_id, entity_type, entity_id, remind_at)
      VALUES (1,'task',1, NOW() + INTERVAL '2 hours');
    `);
    console.log("✅ Seed OK");
  } catch (e) {
    console.error("❌ Seed error:", e.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
})();
