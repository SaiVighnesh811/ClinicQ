// Stores confirmed appointments while computed schedule slots remain in DoctorSchedule.
const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    patientName: { type: String, required: true, trim: true },
    patientPhone: { type: String, trim: true },
    reason: { type: String, trim: true, maxlength: 200 },
    tokenNumber: { type: Number, required: true },
    source: {
      type: String,
      enum: ["online", "front_desk", "waitlist"],
      required: true,
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: [
        "booked",
        "arrived",
        "in_consultation",
        "completed",
        "cancelled",
        "no_show",
      ],
      default: "booked",
    },
    slotHeld: {
      type: Boolean,
      default() {
        return !["cancelled", "no_show"].includes(this.status);
      },
    },
    cancelledAt: Date,
    arrivedAt: Date,
    startedAt: Date,
    completedAt: Date,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    cancelReason: { type: String, maxlength: 200 },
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

appointmentSchema.pre("validate", function syncHeldSlot() {
  // Keep the flag consistent; updateMany/findOneAndUpdate bypass this hook.
  this.slotHeld = !["cancelled", "no_show"].includes(this.status);
});

// Prevent two active appointments from holding the same doctor slot.
appointmentSchema.index(
  { doctor: 1, date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { slotHeld: true },
  },
);
// A patient can hold one appointment per doctor and date; anonymous walk-ins are excluded.
appointmentSchema.index(
  { patient: 1, doctor: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: {
      slotHeld: true,
      patient: { $type: "objectId" },
    },
  },
);
// Supports a patient's appointment history in reverse date order.
appointmentSchema.index({ patient: 1, date: -1 });
// Supports the doctor's daily appointment view and status filtering.
appointmentSchema.index({ doctor: 1, date: 1, status: 1 });
// The database guarantees a doctor has only one patient in consultation at a time.
appointmentSchema.index(
  { doctor: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "in_consultation" },
  },
);

module.exports = mongoose.model("Appointment", appointmentSchema);
