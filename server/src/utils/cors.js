// Turns the frontend URL setting into a clean list the CORS middleware can check.
function parseAllowedOrigins(value) {
  return value
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

module.exports = { parseAllowedOrigins };
