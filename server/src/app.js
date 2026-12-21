// Creates the Express app separately so tests can import it without starting a server.
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const config = require("./config/env");
const routes = require("./routes");
const apiLimiter = require("./middleware/rateLimiters").apiLimiter;
const { parseAllowedOrigins } = require("./utils/cors");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Render sits behind a proxy, so rate limiting needs the real client IP.
app.set("trust proxy", 1);
app.use(helmet());
const allowedOrigins = parseAllowedOrigins(config.CLIENT_URL);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
  }),
);
app.use(express.json({ limit: "10kb" }));

if (config.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

app.use("/api", apiLimiter, routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
