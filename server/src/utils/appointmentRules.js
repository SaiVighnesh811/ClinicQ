// Applies patient cancellation rules using the clinic's local calendar and clock.
const { CANCEL_CUTOFF_MINUTES } = require("../config/rules");
const { todayString, nowMinutes, toMinutes } = require("./dateTime");

function isCancellableByPatient({ date, startTime }, now = new Date()) {
  const today = todayString(now);
  if (date < today) {
    return false;
  }
  if (date > today) {
    return true;
  }
  return toMinutes(startTime) - nowMinutes(now) >= CANCEL_CUTOFF_MINUTES;
}

module.exports = { isCancellableByPatient };
