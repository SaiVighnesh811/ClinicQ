// Keeps the booking thresholds in one place so all appointment flows agree.
const CANCEL_CUTOFF_MINUTES = 60;
const NO_SHOW_LIMIT = 3;
const NO_SHOW_WINDOW_DAYS = 90;
const ACTIVE_STATUSES = ["booked", "arrived", "in_consultation"];

module.exports = {
  CANCEL_CUTOFF_MINUTES,
  NO_SHOW_LIMIT,
  NO_SHOW_WINDOW_DAYS,
  ACTIVE_STATUSES,
};
