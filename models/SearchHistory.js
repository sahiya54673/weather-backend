const mongoose = require('mongoose');

const searchHistorySchema = new mongoose.Schema({
  cityName: {
    type: String,
    required: true,
  },
  temperature: {
    type: Number,
    required: true,
  },
  weather: {
    type: String,
    required: true,
  },
  icon: {
    type: String,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('SearchHistory', searchHistorySchema);
