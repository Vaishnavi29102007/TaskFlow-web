const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '.env') });

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectWithRetry = async (attempts = 3, delayMs = 3000) => {
  for (let i = 1; i <= attempts; i += 1) {
    const connected = await connectDB();
    if (connected) return true;
    if (i < attempts) {
      console.warn(`Retrying MongoDB connection (${i}/${attempts - 1}) in ${delayMs / 1000}s...`);
      await sleep(delayMs);
    }
  }
  return false;
};

const startServer = async () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'YOUR_SECRET_KEY') {
    console.error(
      'FATAL: JWT_SECRET is not configured. Add JWT_SECRET in backend/.env or Render Environment Variables.'
    );
    process.exit(1);
  }

  const dbConnected = await connectWithRetry(3, 3000);
  if (!dbConnected) {
    console.error(
      'FATAL: Express server aborted startup because MongoDB connection failed. Verify MONGODB_URI and Atlas Network Access (0.0.0.0/0).'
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
