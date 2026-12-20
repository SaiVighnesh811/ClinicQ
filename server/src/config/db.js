// Connects the application to MongoDB using the already-validated configuration.
const mongoose = require("mongoose");
const config = require("./env");

async function connectDB() {
  await mongoose.connect(config.MONGO_URI);
  console.log("Connected to MongoDB");
}

module.exports = { connectDB };
