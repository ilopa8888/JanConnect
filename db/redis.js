const { createClient } = require('redis');
 
if (!process.env.REDIS_URL) {
  throw new Error('REDIS_URL must be configured before starting the server.');
}

const redisClient = createClient({ url: process.env.REDIS_URL });

redisClient.on('error', (error) => {
  console.error('Redis connection error:', error);
});

module.exports = redisClient;