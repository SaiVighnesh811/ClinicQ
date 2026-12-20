// Creates the Express app separately so tests can import it without starting a server.
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const config = require("./config/env");
const routes = require("./routes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(helmet());
app.use(cors({ origin: config.CLIENT_URL }));
app.use(express.json({ limit: "10kb" }));

if (config.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
