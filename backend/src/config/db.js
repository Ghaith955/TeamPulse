const mongoose = require('mongoose');
const { mongoUri } = require('./env');

// Opens the MongoDB connection once at startup; the app can't work without it.
module.exports = async function connectDB() {
  try {
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected');
  } catch (e) {
    console.error('MongoDB connection failed:', e.message);
    process.exit(1);
  }
};
