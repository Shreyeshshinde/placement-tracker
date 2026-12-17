const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await connectDB(env.MONGO_URI);
    console.log('MongoDB connected');
    app.listen(env.PORT, () => console.log(`Server listening on port ${env.PORT}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
