const Redis = require('ioredis');
const logger = require('./logger');

let redisClient;

async function connectRedis() {
  redisClient = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });

  redisClient.on('error', (err) => logger.error('Redis error:', err));

  return redisClient;
}

function getRedisClient() {
  if (!redisClient) throw new Error('Redis not connected. Call connectRedis() first.');
  return redisClient;
}

module.exports = { connectRedis, getRedisClient };
