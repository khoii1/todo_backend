import express from "express";
import { getCurrentWeather, getWeatherForecast } from "../controllers/weather.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

router.get("/current", getCurrentWeather);
router.get("/forecast", getWeatherForecast);

export default router;

