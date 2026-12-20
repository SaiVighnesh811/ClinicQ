// Stores days when a doctor is unavailable, using a timezone-neutral date string.
const mongoose = require("mongoose");

const doctorLeaveSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 100,
    },
  },
  { timestamps: true },
);

// Prevents duplicate leave dates even if two requests arrive at the same time.
doctorLeaveSchema.index({ doctor: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("DoctorLeave", doctorLeaveSchema);
