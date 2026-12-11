const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'YOUR_SECRET_KEY') {
    console.error(
      'FATAL: JWT_SECRET is not configured in backend/.env. Please set a strong secret key.'
    );
    process.exit(1);
  }

  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.error(
      'FATAL: Express server aborted startup because MongoDB connection failed. Fix MONGODB_URI / Atlas credentials or Network Access in backend/.env and restart.'
    );
    process.exit(1);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `TaskFlow API server running in ${process.env.NODE_ENV || 'development'} mode on 0.0.0.0:${PORT}`
    );
  });

  const gracefulShutdown = async (signal) => {
    console.log(`${signal} received. Closing HTTP server and MongoDB connection...`);
    server.close(async () => {
      try {
        await mongoose.connection.close();
      } catch (err) {
        console.error('Error closing MongoDB connection:', err.message);
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Promise Rejection:', err.message);
    server.close(() => process.exit(1));
  });
};

startServer();
