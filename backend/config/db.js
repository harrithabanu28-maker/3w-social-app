const mongoose = require('mongoose');

/**
 * Connects to MongoDB using MONGODB_URI.
 * In local development (when MONGODB_URI is not set), falls back to an
 * in-memory MongoDB instance so the app works immediately without a local install.
 */
const connectDB = async () => {
  let uri = process.env.MONGODB_URI;

  if (!uri && process.env.NODE_ENV !== 'production') {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      uri = mongod.getUri();
      console.log('No MONGODB_URI found — started local in-memory MongoDB for development.');
    } catch (err) {
      console.error('Failed to start in-memory MongoDB:', err.message);
    }
  }

  if (!uri) {
    console.error('Missing MONGODB_URI in environment variables. Copy .env.example to .env and set MONGODB_URI.');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
