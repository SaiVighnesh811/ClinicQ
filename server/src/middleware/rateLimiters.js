// Protects login and API endpoints from repeated requests without blocking board polling.
const { rateLimit } = require("express-rate-limit");
const config = require("../config/env");

const limitResponse = {
  success: false,
  message: "Too many attempts. Please try again later.",
};

const sharedOptions = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.NODE_ENV === "test",
  handler: (req, res) => res.status(429).json(limitResponse),
};

const authLimiter = rateLimit({
  ...sharedOptions,
  limit: 20,
});

const apiLimiter = rateLimit({
  ...sharedOptions,
  limit: 600,
  // The public board polls frequently, so it should not use the general API quota.
  skip: (req) =>
    config.NODE_ENV === "test" || req.path.startsWith("/queue/board"),
});

module.exports = { authLimiter, apiLimiter };
