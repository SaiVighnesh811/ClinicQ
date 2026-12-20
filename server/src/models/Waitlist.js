// Stores patients waiting for a full doctor's day so freed slots can be promoted fairly.
const mongoose = require("mongoose");

const waitlistSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: { type: String, required: true },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["waiting", "promoted", "cancelled"],
      default: "waiting",
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
    },
    promotedAt: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

waitlistSchema.index(
  { doctor: 1, date: 1, patient: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "waiting" },
  },
);
waitlistSchema.index({ doctor: 1, date: 1, status: 1, createdAt: 1 });

module.exports = mongoose.model("Waitlist", waitlistSchema);
