// Validates request parts before a route uses them and sends failures to error handling.
const ApiError = require("../utils/ApiError");

function validate(schemas) {
  return function validateRequest(req, res, next) {
    for (const part of ["body", "query", "params"]) {
      const schema = schemas[part];
      if (!schema) {
        continue;
      }

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }));
        return next(ApiError.badRequest("Validation failed", details));
      }

      // Express exposes query as a getter, so keep its parsed form separately.
      if (part === "query") {
        req.validatedQuery = result.data;
      } else {
        req[part] = result.data;
      }
    }

    return next();
  };
}

module.exports = { validate };
