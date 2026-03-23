const express = require('express');
const axios = require('axios');
const SearchHistory = require('../models/SearchHistory');

const router = express.Router();

// Helper to map WMO weather codes to string and icon
const getWeatherCodeInfo = (code) => {
  if (code === 0) return { main: 'Clear', desc: 'Clear sky', icon: '01d' };
  if (code >= 1 && code <= 3) return { main: 'Clouds', desc: 'Partly cloudy', icon: '02d' };
  if (code >= 45 && code <= 48) return { main: 'Fog', desc: 'Foggy', icon: '50d' };
  if (code >= 51 && code <= 55) return { main: 'Drizzle', desc: 'Drizzle', icon: '09d' };
  if (code >= 61 && code <= 65) return { main: 'Rain', desc: 'Rain', icon: '10d' };
  if (code >= 71 && code <= 75) return { main: 'Snow', desc: 'Snowfall', icon: '13d' };
  if (code >= 80 && code <= 82) return { main: 'Rain showers', desc: 'Rain showers', icon: '09d' };
  if (code >= 95 && code <= 99) return { main: 'Thunderstorm', desc: 'Thunderstorm', icon: '11d' };
  return { main: 'Unknown', desc: 'Unknown', icon: '03d' };
};

// GET /api/weather?city=cityName
router.get('/weather', async (req, res) => {
  const { city } = req.query;

  if (!city) {
    return res.status(400).json({ error: 'City name is required' });
  }

  try {
    // 1. Geocode using OpenStreetMap (Nominatim) for flawless global place/state/country mapping
    const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1`;
    const geoResponse = await axios.get(geoUrl, {
      headers: { 'User-Agent': 'WeatherSphereApp/1.0' } // Nominatim requires user-agent
    });
    
    if (!geoResponse.data || geoResponse.data.length === 0) {
      return res.status(404).json({ error: 'Location not found' });
    }
    
    const location = geoResponse.data[0];
    
    // 2. Weather
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;
    const weatherResponse = await axios.get(weatherUrl);
    
    const current = weatherResponse.data.current;
    const weatherInfo = getWeatherCodeInfo(current.weather_code);

    // Format display name nicely (e.g., keep first and last segments)
    const nameParts = location.display_name.split(', ');
    const shortName = nameParts.length > 2 ? `${nameParts[0]}, ${nameParts[nameParts.length - 1]}` : location.display_name;

    const weatherData = {
      cityName: shortName,
      temperature: current.temperature_2m,
      weather: weatherInfo.main,
      description: weatherInfo.desc,
      humidity: current.relative_humidity_2m,
      windSpeed: current.wind_speed_10m,
      icon: weatherInfo.icon,
    };

    // Save to search history
    const historyEntry = new SearchHistory({
      cityName: weatherData.cityName,
      temperature: weatherData.temperature,
      weather: weatherData.weather,
      icon: weatherData.icon,
    });
    await historyEntry.save();

    res.json(weatherData);

  } catch (error) {
    console.error('Weather fetching error:', error.message);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

// GET /api/history
router.get('/history', async (req, res) => {
  try {
    const history = await SearchHistory.find().sort({ date: -1 }).limit(10);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch search history' });
  }
});

module.exports = router;
