// Stores each doctor's weekly availability rules; slots are computed from these rules.
const mongoose = require("mongoose");

const weeklyRuleSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    enabled: { type: Boolean, required: true },
    start: { type: String, default: null },
    end: { type: String, default: null },
    breakStart: { type: String, default: null },
    breakEnd: { type: String, default: null },
  },
  { _id: false },
);

const doctorScheduleSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    slotMinutes: {
      type: Number,
      required: true,
      enum: [10, 15, 20, 30, 45, 60],
    },
    maxAdvanceDays: {
      type: Number,
      min: 1,
      max: 60,
      default: 14,
    },
    weekly: {
      type: [weeklyRuleSchema],
      required: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("DoctorSchedule", doctorScheduleSchema);
