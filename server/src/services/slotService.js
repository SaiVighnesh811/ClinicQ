// Combines computed schedule slots with appointments currently holding those slots.
const Appointment = require("../models/Appointment");
const DoctorLeave = require("../models/DoctorLeave");
const DoctorSchedule = require("../models/DoctorSchedule");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const { todayString, addDays, dayOfWeek, nowMinutes } = require("../utils/dateTime");
const { generateSlots, numberSlots, onlyAfter } = require("../utils/slots");

async function getDaySlots(doctorId, date, options = {}) {
  const doctor = await User.findOne({
    _id: doctorId,
    role: "doctor",
    isActive: true,
  }).select("name doctorProfile");
  if (!doctor) {
    throw ApiError.notFound("Doctor not found");
  }

  const schedule = await DoctorSchedule.findOne({ doctor: doctor._id });
  if (!schedule) {
    throw ApiError.notFound("This doctor has not published a schedule yet");
  }

  const today = todayString();
  // The doctor day view is historical too; patient and front-desk checks stay unchanged.
  if (!options.forDoctor && date < today) {
    throw ApiError.badRequest("You cannot view slots for a past date");
  }
  if (!options.forDoctor && date > addDays(today, schedule.maxAdvanceDays)) {
    throw ApiError.badRequest(
      `Bookings open only ${schedule.maxAdvanceDays} days ahead`,
    );
  }

  const doctorView = {
    id: String(doctor._id),
    name: doctor.name,
    specialization: doctor.doctorProfile?.specialization || "",
  };

  if (await DoctorLeave.exists({ doctor: doctor._id, date })) {
    return {
      date,
      status: "leave",
      message: "Doctor is on leave on this date",
      slots: [],
    };
  }

  const rule = schedule.weekly.find(
    (item) => item.dayOfWeek === dayOfWeek(date),
  );
  if (!rule || !rule.enabled) {
    return {
      date,
      status: "off",
      message: "Doctor does not work on this day",
      slots: [],
    };
  }

  const fullDaySlots = generateSlots({
    start: rule.start,
    end: rule.end,
    breakStart: rule.breakStart,
    breakEnd: rule.breakEnd,
    slotMinutes: schedule.slotMinutes,
  });
  // Number the full day first so today's remaining slots keep their original positions.
  const numberedSlots = numberSlots(fullDaySlots);
  const slots =
    !options.forDoctor && date === today
      ? onlyAfter(numberedSlots, nowMinutes())
      : numberedSlots;
  const heldAppointments = await Appointment.find({
    doctor: doctor._id,
    date,
    slotHeld: true,
  }).select("startTime");
  const takenStarts = new Set(
    heldAppointments.map((appointment) => appointment.startTime),
  );

  return {
    date,
    status: "ok",
    slotMinutes: schedule.slotMinutes,
    doctor: doctorView,
    slots: slots.map((slot) => ({
      startTime: slot.startTime,
      endTime: slot.endTime,
      slotNumber: slot.slotNumber,
      // Chapter 5 marks computed slots unavailable when an appointment holds them.
      available: !takenStarts.has(slot.startTime),
    })),
  };
}

module.exports = { getDaySlots };
