// Defines the API routes that are available before feature modules are added.
const express = require("express");
const mongoose = require("mongoose");
const authRoutes = require("./auth.routes");
const staffRoutes = require("./staff.routes");
const flagRoutes = require("./flag.routes");
const scheduleRoutes = require("./schedule.routes");
const doctorRoutes = require("./doctor.routes");
const appointmentRoutes = require("./appointment.routes");
const waitlistRoutes = require("./waitlist.routes");
const queueRoutes = require("./queue.routes");
const adminRoutes = require("./admin.routes");

const router = express.Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

router.use("/auth", authRoutes);
router.use("/staff", staffRoutes);
router.use("/flags", flagRoutes);
router.use("/schedules", scheduleRoutes);
router.use("/doctors", doctorRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/waitlist", waitlistRoutes);
router.use("/queue", queueRoutes);
router.use("/admin", adminRoutes);

module.exports = router;
