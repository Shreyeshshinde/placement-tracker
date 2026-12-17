require('dotenv').config();

const NODE_ENV = process.env.NODE_ENV || 'development';
const isTest = NODE_ENV === 'test';

const env = {
  NODE_ENV,
  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGO_URI: process.env.MONGO_URI,
  // Tests get a fixed secret so they never depend on a local .env.
  JWT_SECRET: process.env.JWT_SECRET || (isTest ? 'test-secret' : undefined),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
};

// MONGO_URI is not required in tests: mongodb-memory-server supplies one.
const required = isTest ? ['JWT_SECRET'] : ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

module.exports = env;
