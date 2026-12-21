// Computes appointment-sized time slots from rules without storing any slots.
const { toMinutes, toHHmm } = require("./dateTime");

function generateSlots({
  start,
  end,
  breakStart,
  breakEnd,
  slotMinutes,
  afterMinutes = -1,
}) {
  const startMinutes = toMinutes(start);
  const endMinutes = toMinutes(end);
  const breakStartMinutes = breakStart == null ? null : toMinutes(breakStart);
  const breakEndMinutes = breakEnd == null ? null : toMinutes(breakEnd);
  const slots = [];

  for (
    let slotStart = startMinutes;
    slotStart + slotMinutes <= endMinutes;
    slotStart += slotMinutes
  ) {
    const slotEnd = slotStart + slotMinutes;
    const overlapsBreak =
      breakStartMinutes !== null &&
      slotStart < breakEndMinutes &&
      slotEnd > breakStartMinutes;

    if (slotStart > afterMinutes && !overlapsBreak) {
      slots.push({
        startTime: toHHmm(slotStart),
        endTime: toHHmm(slotEnd),
      });
    }
  }

  return slots;
}

function numberSlots(slots) {
  return slots.map((slot, index) => ({
    ...slot,
    slotNumber: index + 1,
  }));
}

function onlyAfter(slots, afterMinutes) {
  return slots.filter(
    (slot) => toMinutes(slot.startTime) > afterMinutes,
  );
}

module.exports = { generateSlots, numberSlots, onlyAfter };
