// Starts the HTTP server only after the MongoDB connection succeeds.
const app = require("./app");
const config = require("./config/env");
const { connectDB } = require("./config/db");

process.on("unhandledRejection", (error) => {
  console.error("Unhandled promise rejection:", error);
  process.exit(1);
});

connectDB()
  .then(() => {
    app.listen(config.PORT, () => {
      console.log(`ClinicQ server listening on port ${config.PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB:", error);
    process.exit(1);
  });
