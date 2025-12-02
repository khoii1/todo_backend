import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { initializeFCM } from "./services/fcm.service.js";
import { startEventNotificationJob } from "./jobs/event-notification.job.js";

// Routes
import authRoutes from "./routes/auth.route.js";
import todoRoutes from "./routes/todo.route.js";
import tagRoutes from "./routes/tag.route.js";
import reminderRoutes from "./routes/reminder.route.js";
import expenseCategoryRoutes from "./routes/expense-category.route.js";
import transactionRoutes from "./routes/transaction.route.js";
import budgetRoutes from "./routes/budget.route.js";
import eventRoutes from "./routes/event.route.js";
import userRoutes from "./routes/user.route.js";
import weatherRoutes from "./routes/weather.route.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
connectDB();

// Initialize Firebase Admin (async)
initializeFCM().catch((error) => {
  console.error("Failed to initialize Firebase:", error);
});

// Middlewares
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

// Health check
app.get("/health", (req, res) => {
  res.json({ success: true, message: "Server is running" });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/todos", todoRoutes);
app.use("/api/tags", tagRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/expense-categories", expenseCategoryRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/users", userRoutes);
app.use("/api/weather", weatherRoutes);

// Error handler
app.use(errorHandler);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);

  // Start scheduled jobs after server starts
  startEventNotificationJob();
});
