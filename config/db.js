// MongoDB connection setup using Mongoose
const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('MONGO_URI not set. Please set it in environment variables.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri, {
      // Mongoose 8 uses modern defaults; options kept minimal
    });
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;


