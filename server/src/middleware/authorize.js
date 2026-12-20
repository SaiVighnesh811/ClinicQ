// Restricts routes by role; this middleware must be used after authenticate.
const ApiError = require("../utils/ApiError");

function authorize(...allowedRoles) {
  return function authorizeUser(req, res, next) {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }

    return next();
  };
}

module.exports = authorize;
