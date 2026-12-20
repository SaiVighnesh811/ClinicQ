// Creates the first administrator from environment settings when run manually.
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const config = require("../config/env");
const { connectDB } = require("../config/db");
const User = require("../models/User");
const { passwordSchema } = require("../validators/auth.validators");

async function seedAdmin() {
  try {
    if (!config.ADMIN_EMAIL || !config.ADMIN_PASSWORD) {
      console.error("ADMIN_EMAIL and ADMIN_PASSWORD must both be set");
      process.exitCode = 1;
      return;
    }

    const passwordResult = passwordSchema.safeParse(config.ADMIN_PASSWORD);
    if (!passwordResult.success) {
      passwordResult.error.issues.forEach((issue) => {
        console.error(issue.message);
      });
      process.exitCode = 1;
      return;
    }

    await connectDB();
    const existingAdmin = await User.findOne({ role: "admin" });
    if (existingAdmin) {
      console.log("Admin already exists");
      return;
    }

    const passwordHash = await bcrypt.hash(config.ADMIN_PASSWORD, 10);
    await User.create({
      name: "System Admin",
      email: config.ADMIN_EMAIL,
      passwordHash,
      role: "admin",
      mustChangePassword: false,
    });
    console.log(`Admin created: ${config.ADMIN_EMAIL}`);
  } catch (error) {
    console.error("Failed to seed admin:", error.message);
    process.exitCode = 1;
  } finally {
    try {
      await mongoose.disconnect();
    } catch (error) {
      console.error("Failed to disconnect from MongoDB:", error.message);
      process.exitCode = 1;
    }
  }
}

seedAdmin();
