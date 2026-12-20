// Authenticates bearer tokens by loading the current user from the database.
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");
const { verifyToken } = require("../utils/token");

function buildAuthenticate({ allowPendingPasswordChange }) {
  return asyncHandler(async (req, res, next) => {
    const authorization = req.get("Authorization");
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);
    if (!match) {
      return next(ApiError.unauthorized());
    }

    const payload = verifyToken(match[1]);
    const user = await User.findById(payload.sub);
    if (!user) {
      return next(ApiError.unauthorized());
    }

    if (user.isActive === false) {
      return next(ApiError.forbidden("Your account has been deactivated"));
    }

    if (user.mustChangePassword && !allowPendingPasswordChange) {
      return next(
        ApiError.forbidden("You must change your temporary password first", [
          { code: "PASSWORD_CHANGE_REQUIRED" },
        ]),
      );
    }

    // Use the database record rather than a possibly outdated role in the token.
    req.user = user;
    return next();
  });
}

const authenticate = buildAuthenticate({
  allowPendingPasswordChange: false,
});
const authenticateAllowPending = buildAuthenticate({
  allowPendingPasswordChange: true,
});

module.exports = {
  buildAuthenticate,
  authenticate,
  authenticateAllowPending,
};
