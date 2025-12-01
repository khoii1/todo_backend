// MongoDB doesn't require explicit migration scripts like SQL databases
// Schemas are created automatically when models are used
// This script can be used to verify connection and create indexes if needed

import { connectDB } from "../src/config/db.js";
import mongoose from "../src/config/db.js";

(async () => {
  try {
    await connectDB();
    
    // Import models to ensure schemas are registered
    await import("../src/models/user.model.js");
    await import("../src/models/todo.model.js");
    await import("../src/models/tag.model.js");
    await import("../src/models/reminder.model.js");
    await import("../src/models/expense-category.model.js");
    await import("../src/models/transaction.model.js");
    await import("../src/models/budget.model.js");
    await import("../src/models/event.model.js");
    
    // Sync indexes (Mongoose will create indexes defined in schemas)
    await mongoose.connection.syncIndexes();
    
    console.log("✅ MongoDB connection verified and indexes synced");
    console.log("✅ Migration OK - MongoDB schemas are ready");
  } catch (e) {
    console.error("❌ Migration error:", e.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
})();
