// Starts the HTTP server only after the MongoDB connection succeeds.
const app = require("./app");
const config = require("./config/env");
const { connectDB } = require("./config/db");
const Appointment = require("./models/Appointment");
const Waitlist = require("./models/Waitlist");

process.on("unhandledRejection", (error) => {
  console.error("Unhandled promise rejection:", error);
  process.exit(1);
});

async function startServer() {
  await connectDB();
  // Build partial unique indexes before requests can create overlapping bookings.
  await Promise.all([Appointment.init(), Waitlist.init()]);
  app.listen(config.PORT, () => {
    console.log(`ClinicQ server listening on port ${config.PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start ClinicQ server:", error);
  process.exit(1);
});
