import { connectDB } from "../src/config/db.js";
import mongoose from "../src/config/db.js";
import bcrypt from "bcryptjs";
import { UserModel } from "../src/models/user.model.js";
import { TagModel } from "../src/models/tag.model.js";
import { TodoModel } from "../src/models/todo.model.js";
import { ReminderModel } from "../src/models/reminder.model.js";

(async () => {
  try {
    await connectDB();

    // Create demo user
    let user = await UserModel.findByEmail("demo@example.com");
    if (!user) {
      const hash = await bcrypt.hash("123456", 10);
      user = await UserModel.create({
        email: "demo@example.com",
        password_hash: hash,
        full_name: "Demo User",
      });
    }

    const userId = user._id ? user._id.toString() : user.id;

    // Create tag
    let tag = await TagModel.findByName("Học tập", userId);
    if (!tag) {
      tag = await TagModel.create(userId, { name: "Học tập" });
    }

    // Create todo
    const existingTodos = await TodoModel.findAll(userId);
    if (existingTodos.length === 0) {
      const todo = await TodoModel.create(userId, {
        title: "Viết báo cáo",
        priority: 2,
        tag_ids: [tag._id ? tag._id.toString() : tag.id],
      });

      // Create reminder for the todo
      const remindAt = new Date();
      remindAt.setHours(remindAt.getHours() + 2);
      await ReminderModel.create(userId, {
        entity_type: "task",
        entity_id: todo.id || (todo._id ? todo._id.toString() : null),
        remind_at: remindAt,
      });
    }

    console.log("✅ Seed OK");
  } catch (e) {
    console.error("❌ Seed error:", e.message);
    console.error(e);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
})();
