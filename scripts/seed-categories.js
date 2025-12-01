import { connectDB } from "../src/config/db.js";
import mongoose from "../src/config/db.js";
import { ExpenseCategoryModel } from "../src/models/expense-category.model.js";

// Default categories for Vietnamese users - only the most common ones
const defaultCategories = {
  expense: [
    { name: "Ăn uống", icon: "restaurant", color: "#FF6B6B" },
    { name: "Mua sắm", icon: "shopping_bag", color: "#4ECDC4" },
    { name: "Giao thông", icon: "directions_car", color: "#45B7D1" },
    { name: "Hóa đơn", icon: "receipt", color: "#BB8FCE" },
    { name: "Khác", icon: "more_horiz", color: "#95A5A6" },
  ],
  income: [
    { name: "Lương", icon: "account_balance_wallet", color: "#2ECC71" },
    { name: "Thưởng", icon: "card_giftcard", color: "#F39C12" },
    { name: "Đầu tư", icon: "trending_up", color: "#3498DB" },
    { name: "Kinh doanh", icon: "store", color: "#9B59B6" },
    { name: "Khác", icon: "more_horiz", color: "#95A5A6" },
  ],
};

(async () => {
  try {
    await connectDB();

    // Get all users
    const mongoose = await import("../src/config/db.js");
    const User =
      mongoose.default.connection.models.User || mongoose.default.model("User");
    const users = await User.find({}).lean();

    for (const user of users) {
      const userId = user._id ? user._id.toString() : user.id;

      // Check if user already has categories
      const existingCategories = await ExpenseCategoryModel.findAll(userId);

      if (existingCategories.length === 0) {
        console.log(
          `Creating default categories for user: ${
            user.email || user.full_name
          }`
        );

        // Create expense categories
        for (const category of defaultCategories.expense) {
          await ExpenseCategoryModel.create(userId, {
            name: category.name,
            type: "expense",
            icon: category.icon,
            color: category.color,
          });
        }

        // Create income categories
        for (const category of defaultCategories.income) {
          await ExpenseCategoryModel.create(userId, {
            name: category.name,
            type: "income",
            icon: category.icon,
            color: category.color,
          });
        }

        console.log(
          `✅ Created default categories for user: ${
            user.email || user.full_name
          }`
        );
      } else {
        console.log(
          `User ${
            user.email || user.full_name
          } already has categories, skipping...`
        );
      }
    }

    console.log("✅ Seed categories OK");
  } catch (e) {
    console.error("❌ Seed categories error:", e.message);
    console.error(e);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
})();
