const { rateLimit } = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const redisClient = require('../db/redis');

function createIpLimiter(prefix, limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      return res.status(429).json({
        message: 'Too many requests. Please try again later.',
      });
    },
    store: new RedisStore({
      prefix: `janconnect:${prefix}:`,
      sendCommand: (...args) => redisClient.sendCommand(args),
    }),
  });
}

module.exports = {
  sendCodeLimiter: createIpLimiter('send-code', 5),
  verifyCodeLimiter: createIpLimiter('verify-code', 10),
  signupLimiter: createIpLimiter('signup', 10),
};
