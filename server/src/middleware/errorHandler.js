// Converts known server errors into safe, consistent JSON responses.
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");
const config = require("../config/env");

function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = "Internal server error";
  let errors;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.details;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.entries(err.errors).map(([field, issue]) => ({
      field,
      message: issue.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = err.keyValue || err.keyPattern || {};
    const field = Object.keys(fields)[0];
    message = `${field || "Value"} already exists`;
  } else if (
    err instanceof jwt.JsonWebTokenError ||
    err instanceof jwt.TokenExpiredError
  ) {
    statusCode = 401;
    message = "Invalid or expired token";
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Malformed JSON";
  } else if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body too large";
  } else {
    console.error(err);
  }

  const response = { success: false, message };
  if (errors !== undefined) {
    response.errors = errors;
  }
  if (config.NODE_ENV === "development") {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;
