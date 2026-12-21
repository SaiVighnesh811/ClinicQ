// Merges generated slots with appointment details for a doctor's daily schedule view.
const { toMinutes } = require("./dateTime");

function mergeSlotsWithAppointments(
  slots,
  appointments,
  { date, today, nowMin },
) {
  const appointmentByStart = new Map();
  for (const appointment of appointments) {
    if (!appointmentByStart.has(appointment.startTime)) {
      appointmentByStart.set(appointment.startTime, appointment);
    }
  }

  return slots.map((slot) => {
    const appointment = appointmentByStart.get(slot.startTime) || null;
    return {
      startTime: slot.startTime,
      endTime: slot.endTime,
      slotNumber: slot.slotNumber,
      state: appointment ? "booked" : "free",
      passed:
        date < today || (date === today && toMinutes(slot.endTime) <= nowMin),
      appointment,
    };
  });
}

function summarizeDay(merged) {
  const summary = {
    total: merged.length,
    booked: 0,
    free: 0,
    freeUpcoming: 0,
  };

  for (const slot of merged) {
    if (slot.state === "booked") {
      summary.booked += 1;
    } else {
      summary.free += 1;
      if (!slot.passed) {
        summary.freeUpcoming += 1;
      }
    }
  }

  return summary;
}

module.exports = { mergeSlotsWithAppointments, summarizeDay };
