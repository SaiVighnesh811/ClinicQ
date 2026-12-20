// Defines the API routes that are available before feature modules are added.
const express = require("express");
const mongoose = require("mongoose");
const authRoutes = require("./auth.routes");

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

// Future route modules (staff, doctors, and appointments) will be mounted here.

module.exports = router;
