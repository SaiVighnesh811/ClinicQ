// Lets patients join, review, and leave the queue for a fully booked clinic date.
const Appointment = require("../models/Appointment");
const Waitlist = require("../models/Waitlist");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { isBlockedForOnlineBooking } = require("../services/bookingService");
const { getDaySlots } = require("../services/slotService");

const ONLINE_BOOKING_BLOCK_MESSAGE =
  "Online booking is blocked after 3 missed appointments. Please contact the front desk.";

const join = asyncHandler(async (req, res) => {
  const { doctorId, date } = req.body;
  if (await isBlockedForOnlineBooking(req.user._id)) {
    throw ApiError.forbidden(ONLINE_BOOKING_BLOCK_MESSAGE);
  }

  const day = await getDaySlots(doctorId, date);
  if (day.status !== "ok") {
    throw ApiError.badRequest(day.message);
  }
  if (day.slots.length === 0) {
    throw ApiError.badRequest("There are no slots to wait for on this date");
  }
  if (day.slots.some((slot) => slot.available)) {
    throw ApiError.badRequest(
      "Slots are still available on this date. Please book one directly.",
    );
  }
  if (
    await Appointment.exists({
      patient: req.user._id,
      doctor: doctorId,
      date,
      slotHeld: true,
    })
  ) {
    throw ApiError.conflict(
      "You already have an appointment with this doctor on this date",
    );
  }

  let entry;
  try {
    entry = await Waitlist.create({
      doctor: doctorId,
      date,
      patient: req.user._id,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw ApiError.conflict("You are already on this waitlist");
    }
    throw error;
  }
  res.status(201).json({ success: true, data: { entry } });
});

const mine = asyncHandler(async (req, res) => {
  const entries = await Waitlist.find({ patient: req.user._id })
    .sort({ date: -1, createdAt: -1 })
    .limit(100)
    .populate("doctor", "name doctorProfile");
  res.json({ success: true, data: { entries } });
});

const leave = asyncHandler(async (req, res) => {
  const entry = await Waitlist.findOneAndUpdate(
    { _id: req.params.id, patient: req.user._id, status: "waiting" },
    { status: "cancelled" },
    { new: true },
  );
  if (!entry) {
    throw ApiError.notFound("Waitlist entry not found");
  }
  res.json({ success: true, data: { entry } });
});

module.exports = { join, mine, leave };
