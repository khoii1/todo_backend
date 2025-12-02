import { ok, badRequest } from "../utils/http.js";
import { WeatherService } from "../services/weather.service.js";

/**
 * Lấy thời tiết hiện tại theo thành phố hoặc tọa độ
 */
export const getCurrentWeather = async (req, res, next) => {
  try {
    const { city, lat, lon } = req.query;
    
    if (!city && (!lat || !lon)) {
      return badRequest(res, "City parameter or lat/lon parameters are required");
    }

    const today = new Date();
    try {
      let weather;
      if (lat && lon) {
        // Sử dụng tọa độ trực tiếp
        weather = await WeatherService.getWeatherByDate(
          parseFloat(lat),
          parseFloat(lon),
          today
        );
      } else {
        // Sử dụng tên thành phố
        weather = await WeatherService.getWeatherByCity(city, today);
      }
      return ok(res, weather);
    } catch (weatherError) {
      console.error("Weather error in controller:", weatherError.message);
      return ok(res, {
        error: weatherError.message || "Không thể lấy thông tin thời tiết",
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * Lấy dự báo thời tiết 5 ngày tới theo thành phố hoặc tọa độ
 */
export const getWeatherForecast = async (req, res, next) => {
  try {
    const { city, lat, lon, days = 5 } = req.query;
    
    if (!city && (!lat || !lon)) {
      return badRequest(res, "City parameter or lat/lon parameters are required");
    }

    const forecastDays = Math.min(parseInt(days) || 5, 5); // Tối đa 5 ngày
    
    try {
      const forecasts = [];
      const today = new Date();
      
      for (let i = 0; i < forecastDays; i++) {
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + i);
        targetDate.setHours(12, 0, 0, 0); // Set về giữa trưa
        
        try {
          let weather;
          if (lat && lon) {
            // Sử dụng tọa độ trực tiếp
            weather = await WeatherService.getWeatherByDate(
              parseFloat(lat),
              parseFloat(lon),
              targetDate
            );
          } else {
            // Sử dụng tên thành phố
            weather = await WeatherService.getWeatherByCity(city, targetDate);
          }
          
          forecasts.push({
            date: targetDate.toISOString(),
            day: i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : `+${i} ngày`,
            ...weather,
          });
        } catch (e) {
          // Skip nếu không lấy được weather cho ngày này
          console.error(`Error getting weather for day ${i}:`, e.message);
        }
      }
      
      return ok(res, {
        city: city || 'Current Location',
        forecasts: forecasts,
      });
    } catch (weatherError) {
      console.error("Weather forecast error:", weatherError.message);
      return ok(res, {
        error: weatherError.message || "Không thể lấy dự báo thời tiết",
      });
    }
  } catch (error) {
    next(error);
  }
};

