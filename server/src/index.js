require('dotenv').config();
const app = require('./app');
const { connectRedis } = require('./utils/redis');
const { startWorkers } = require('./jobs/worker');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    // Connect Redis for BullMQ
    await connectRedis();
    logger.info('Redis connected');

    // Start background job workers
    startWorkers();
    logger.info('Background workers started');

    app.listen(PORT, () => {
      logger.info(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
