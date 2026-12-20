// Handles patient booking, front-desk appointments, appointment lists, and cancellation.
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { isCancellableByPatient } = require("../utils/appointmentRules");
const {
  isBlockedForOnlineBooking,
  createAppointment,
  promoteFromWaitlist,
} = require("../services/bookingService");

const ONLINE_BOOKING_BLOCK_MESSAGE =
  "Online booking is blocked after 3 missed appointments. Please contact the front desk.";

const book = asyncHandler(async (req, res) => {
  if (await isBlockedForOnlineBooking(req.user._id)) {
    throw ApiError.forbidden(ONLINE_BOOKING_BLOCK_MESSAGE);
  }

  const appointment = await createAppointment({
    ...req.body,
    patient: req.user,
    patientName: req.user.name,
    patientPhone: req.user.phone,
    bookedBy: req.user._id,
    source: "online",
  });
  res.status(201).json({ success: true, data: { appointment } });
});

const walkIn = asyncHandler(async (req, res) => {
  const { patientEmail, ...booking } = req.body;
  let patient = null;
  if (patientEmail) {
    patient = await User.findOne({
      email: patientEmail,
      role: "patient",
      isActive: true,
    });
    if (!patient) {
      throw ApiError.notFound("No patient account found with this email");
    }
  }

  const appointment = await createAppointment({
    ...booking,
    patient,
    bookedBy: req.user._id,
    source: "front_desk",
  });
  res.status(201).json({ success: true, data: { appointment } });
});

const mine = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patient: req.user._id })
    .sort({ date: -1, startTime: -1 })
    .limit(200)
    .populate("doctor", "name doctorProfile");
  res.json({ success: true, data: { appointments } });
});

const day = asyncHandler(async (req, res) => {
  const { doctorId, date } = req.validatedQuery;
  const appointments = await Appointment.find({ doctor: doctorId, date })
    .select(
      "patientName patientPhone reason source status tokenNumber startTime endTime doctor date",
    )
    .sort({ startTime: 1, tokenNumber: 1 });
  res.json({ success: true, data: { appointments } });
});

const cancel = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    throw ApiError.notFound("Appointment not found");
  }

  if (req.user.role === "patient") {
    if (String(appointment.patient) !== String(req.user._id)) {
      throw ApiError.notFound("Appointment not found");
    }
    if (!isCancellableByPatient(appointment)) {
      throw ApiError.badRequest(
        "Online cancellation closes 60 minutes before the appointment. Please call the front desk.",
      );
    }
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: appointment._id, status: "booked" },
    {
      status: "cancelled",
      slotHeld: false,
      cancelledAt: new Date(),
      cancelledBy: req.user._id,
      cancelReason: req.body.reason,
    },
    { new: true },
  );
  if (!updated) {
    throw ApiError.conflict("Only booked appointments can be cancelled");
  }

  let promotedAppointment = null;
  try {
    promotedAppointment = await promoteFromWaitlist(
      updated.doctor,
      updated.date,
      updated.startTime,
    );
  } catch (error) {
    // A successful cancellation must remain successful if waitlist promotion fails.
    console.error("Waitlist promotion failed after appointment cancellation:", error);
  }

  res.json({
    success: true,
    data: { appointment: updated, promoted: Boolean(promotedAppointment) },
  });
});

module.exports = { book, walkIn, mine, day, cancel };
