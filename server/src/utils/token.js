// Signs and verifies the JSON web tokens used to identify authenticated users.
const jwt = require("jsonwebtoken");
const config = require("../config/env");

function signToken(user) {
  return jwt.sign(
    { role: user.role },
    config.JWT_SECRET,
    {
      subject: String(user._id),
      expiresIn: config.JWT_EXPIRES_IN,
    },
  );
}

function verifyToken(token) {
  return jwt.verify(token, config.JWT_SECRET);
}

module.exports = { signToken, verifyToken };
