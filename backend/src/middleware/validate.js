import { validationResult, matchedData } from 'express-validator';
import ApiError from '../utils/ApiError.js';

// Runs a list of express-validator rules, then either:
// - stops the request with a 400 VALIDATION_ERROR listing every bad field, or
// - stores only the validated fields in req.validated and continues.
//
// Usage in a route file:
//   router.post('/clubs', validate(createClubRules), clubController.create);
//
// Controllers should read input from req.validated.body / .params / .query
// instead of req.body, so fields that have no rule are ignored.
export default function validate(rules) {
  return async (req, res, next) => {
    for (const rule of rules) {
      await rule.run(req);
    }

    const result = validationResult(req);
    if (!result.isEmpty()) {
      const details = result.array({ onlyFirstError: true }).map((error) => ({
        field: error.path,
        location: error.location,
        message: error.msg,
      }));
      return next(ApiError.validation(details));
    }

    req.validated = {
      body: matchedData(req, { locations: ['body'] }),
      params: matchedData(req, { locations: ['params'] }),
      query: matchedData(req, { locations: ['query'] }),
    };
    return next();
  };
}
