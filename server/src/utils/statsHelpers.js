// Fills missing chart dates and calculates a rounded no-show rate.
const { addDays } = require("./dateTime");

function fillDays(startDate, days, byDate) {
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(startDate, index);
    const counts = byDate[date] || {};
    return {
      date,
      total: counts.total || 0,
      completed: counts.completed || 0,
      noShow: counts.noShow || 0,
      cancelled: counts.cancelled || 0,
    };
  });
}

function noShowRate(completed, noShow) {
  const total = completed + noShow;
  return total === 0 ? 0 : Math.round((noShow / total) * 100);
}

module.exports = { fillDays, noShowRate };
