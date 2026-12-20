// Creates appointments safely and promotes the earliest eligible waitlist patient.
const Appointment = require("../models/Appointment");
const Counter = require("../models/Counter");
const Waitlist = require("../models/Waitlist");
const ApiError = require("../utils/ApiError");
const { NO_SHOW_LIMIT, NO_SHOW_WINDOW_DAYS } = require("../config/rules");
const { todayString, addDays } = require("../utils/dateTime");
const { getDaySlots } = require("./slotService");

async function isBlockedForOnlineBooking(patientId) {
  const count = await Appointment.countDocuments({
    patient: patientId,
    status: "no_show",
    date: { $gte: addDays(todayString(), -NO_SHOW_WINDOW_DAYS) },
  });
  return count >= NO_SHOW_LIMIT;
}

async function createAppointment({
  doctorId,
  date,
  startTime,
  patient,
  patientName,
  patientPhone,
  reason,
  bookedBy,
  source,
}) {
  const day = await getDaySlots(doctorId, date);
  if (day.status !== "ok") {
    throw ApiError.badRequest(day.message);
  }

  const slot = day.slots.find((item) => item.startTime === startTime);
  if (!slot) {
    throw ApiError.badRequest("This time is not an available slot");
  }
  if (!slot.available) {
    throw ApiError.conflict(
      "This slot was just booked. Please choose another",
      [{ code: "SLOT_TAKEN" }],
    );
  }

  if (
    patient &&
    (await Appointment.exists({
      patient: patient._id,
      doctor: doctorId,
      date,
      slotHeld: true,
    }))
  ) {
    throw ApiError.conflict(
      "You already have an appointment with this doctor on this date",
      [{ code: "PATIENT_ALREADY_BOOKED" }],
    );
  }

  const tokenNumber = await Counter.nextSequence(`${doctorId}:${date}`);
  try {
    const appointment = await Appointment.create({
      doctor: doctorId,
      date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      patient: patient?._id,
      patientName,
      patientPhone,
      reason,
      tokenNumber,
      source,
      bookedBy,
    });
    await appointment.populate("doctor", "name doctorProfile");
    return appointment;
  } catch (error) {
    if (error.code === 11000) {
      if (Object.prototype.hasOwnProperty.call(error.keyPattern || {}, "patient")) {
        throw ApiError.conflict(
          "You already have an appointment with this doctor on this date",
          [{ code: "PATIENT_ALREADY_BOOKED" }],
        );
      }
      throw ApiError.conflict(
        "This slot was just booked. Please choose another",
        [{ code: "SLOT_TAKEN" }],
      );
    }
    throw error;
  }
}

async function promoteFromWaitlist(doctorId, date, startTime) {
  let day;
  try {
    day = await getDaySlots(doctorId, date);
  } catch {
    return null;
  }
  if (
    day.status !== "ok" ||
    !day.slots.some(
      (slot) => slot.startTime === startTime && slot.available,
    )
  ) {
    return null;
  }

  // First come, first served keeps waitlist promotion fair and predictable.
  const entries = await Waitlist.find({
    doctor: doctorId,
    date,
    status: "waiting",
  })
    .sort({ createdAt: 1 })
    .populate("patient", "name phone isActive");

  for (const entry of entries) {
    const patient = entry.patient;
    if (!patient || !patient.isActive || (await isBlockedForOnlineBooking(patient._id))) {
      continue;
    }

    // Claim the waiting entry first so a concurrent leave request cannot still be promoted.
    const claimedEntry = await Waitlist.findOneAndUpdate(
      { _id: entry._id, status: "waiting" },
      { status: "promoted" },
      { new: true },
    );
    if (!claimedEntry) {
      continue;
    }

    try {
      const appointment = await createAppointment({
        doctorId,
        date,
        startTime,
        patient,
        patientName: patient.name,
        patientPhone: patient.phone,
        bookedBy: patient._id,
        source: "waitlist",
      });
      claimedEntry.appointment = appointment._id;
      claimedEntry.promotedAt = new Date();
      await claimedEntry.save();
      return appointment;
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.details?.some((detail) => detail.code === "PATIENT_ALREADY_BOOKED")
      ) {
        claimedEntry.status = "cancelled";
        await claimedEntry.save();
        continue;
      }
      if (
        error instanceof ApiError &&
        error.details?.some((detail) => detail.code === "SLOT_TAKEN")
      ) {
        claimedEntry.status = "waiting";
        await claimedEntry.save();
        return null;
      }
      claimedEntry.status = "waiting";
      await claimedEntry.save();
      throw error;
    }
  }
  return null;
}

module.exports = {
  isBlockedForOnlineBooking,
  createAppointment,
  promoteFromWaitlist,
};
