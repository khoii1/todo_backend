import axios from "axios";

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;
const OPENWEATHER_BASE_URL = "https://api.openweathermap.org/data/2.5";

// Cache để tránh gọi API quá nhiều (cache 1 giờ)
const weatherCache = new Map();
const CACHE_DURATION = 60 * 60 * 1000; // 1 giờ

export const WeatherService = {
  /**
   * Lấy thời tiết theo ngày và tọa độ (lat, lon)
   * @param {number} lat - Vĩ độ
   * @param {number} lon - Kinh độ
   * @param {Date} date - Ngày cần lấy thời tiết
   * @returns {Promise<Object>} Thông tin thời tiết
   */
  getWeatherByDate: async (lat, lon, date) => {
    if (!OPENWEATHER_API_KEY) {
      console.error("OpenWeatherMap API key is missing in getWeatherByDate!");
      throw new Error("OpenWeatherMap API key not configured");
    }

    // Tạo cache key
    const cacheKey = `${lat}_${lon}_${date.toISOString().split("T")[0]}`;
    const cached = weatherCache.get(cacheKey);
    
    // Kiểm tra cache
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    try {
      // Lấy thời tiết hiện tại và dự báo 5 ngày
      const response = await axios.get(`${OPENWEATHER_BASE_URL}/forecast`, {
        params: {
          lat: lat,
          lon: lon,
          appid: OPENWEATHER_API_KEY,
          units: "metric", // Nhiệt độ theo Celsius
          lang: "vi", // Tiếng Việt
        },
      });

      // Đảm bảo forecasts là một array
      const forecasts = Array.isArray(response.data?.list) 
        ? response.data.list 
        : [];
      
      // Tìm forecast gần nhất với ngày event
      const targetDate = new Date(date);
      targetDate.setHours(12, 0, 0, 0); // Set về giữa trưa để so sánh
      
      let closestForecast = null;
      let minDiff = Infinity;

      for (const forecast of forecasts) {
        if (!forecast || typeof forecast.dt !== 'number') continue;
        const forecastDate = new Date(forecast.dt * 1000);
        const diff = Math.abs(forecastDate - targetDate);
        
        if (diff < minDiff) {
          minDiff = diff;
          closestForecast = forecast;
        }
      }

      if (!closestForecast) {
        // Nếu không tìm thấy forecast, lấy thời tiết hiện tại
        const currentResponse = await axios.get(`${OPENWEATHER_BASE_URL}/weather`, {
          params: {
            lat: lat,
            lon: lon,
            appid: OPENWEATHER_API_KEY,
            units: "metric",
            lang: "vi",
          },
        });
        
        // Kiểm tra weather array an toàn
        const weatherArray = Array.isArray(currentResponse.data.weather) 
          ? currentResponse.data.weather 
          : [];
        const weatherItem = weatherArray.length > 0 ? weatherArray[0] : {};
        
        const weather = {
          temperature: Math.round(currentResponse.data.main?.temp || 0),
          description: weatherItem.description || "Không có mô tả",
          icon: weatherItem.icon || "01d",
          humidity: currentResponse.data.main?.humidity || 0,
          windSpeed: currentResponse.data.wind?.speed || 0,
        };

        // Lưu vào cache
        weatherCache.set(cacheKey, {
          data: weather,
          timestamp: Date.now(),
        });

        return weather;
      }

      // Format weather data - kiểm tra weather array an toàn
      const weatherArray = Array.isArray(closestForecast.weather) 
        ? closestForecast.weather 
        : [];
      const weatherItem = weatherArray.length > 0 ? weatherArray[0] : {};
      
      const weather = {
        temperature: Math.round(closestForecast.main?.temp || 0),
        description: weatherItem.description || "Không có mô tả",
        icon: weatherItem.icon || "01d",
        humidity: closestForecast.main?.humidity || 0,
        windSpeed: closestForecast.wind?.speed || 0,
      };

      // Lưu vào cache
      weatherCache.set(cacheKey, {
        data: weather,
        timestamp: Date.now(),
      });

      return weather;
    } catch (error) {
      console.error("Error fetching weather:", error.response?.data || error.message);
      throw new Error("Không thể lấy thông tin thời tiết");
    }
  },

  /**
   * Lấy thời tiết theo tên thành phố
   * @param {string} cityName - Tên thành phố
   * @param {Date} date - Ngày cần lấy thời tiết
   * @returns {Promise<Object>} Thông tin thời tiết
   */
  getWeatherByCity: async (cityName, date) => {
    if (!OPENWEATHER_API_KEY) {
      console.error("OpenWeatherMap API key is missing!");
      throw new Error("OpenWeatherMap API key not configured");
    }

    try {
      // Lấy tọa độ của thành phố
      const geoResponse = await axios.get(
        `https://api.openweathermap.org/geo/1.0/direct`,
        {
          params: {
            q: cityName,
            limit: 1,
            appid: OPENWEATHER_API_KEY,
          },
        }
      );

      if (!geoResponse.data || geoResponse.data.length === 0) {
        console.error(`City not found: ${cityName}`);
        // Thử với tên thành phố khác
        const fallbackCity = "Hanoi";
        const fallbackResponse = await axios.get(
          `https://api.openweathermap.org/geo/1.0/direct`,
          {
            params: {
              q: fallbackCity,
              limit: 1,
              appid: OPENWEATHER_API_KEY,
            },
          }
        );
        
        if (!fallbackResponse.data || fallbackResponse.data.length === 0) {
          throw new Error("Không tìm thấy thành phố");
        }
        
        const { lat, lon } = fallbackResponse.data[0];
        return await WeatherService.getWeatherByDate(lat, lon, date);
      }

      const { lat, lon } = geoResponse.data[0];
      return await WeatherService.getWeatherByDate(lat, lon, date);
    } catch (error) {
      console.error("Error fetching weather by city:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        cityName: cityName,
      });
      
      // Nếu là lỗi API key
      if (error.response?.status === 401) {
        throw new Error("API key không hợp lệ. Vui lòng kiểm tra lại.");
      }
      
      throw new Error(error.message || "Không thể lấy thông tin thời tiết");
    }
  },
};

