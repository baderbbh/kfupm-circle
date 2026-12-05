import { validationResult, matchedData } from 'express-validator';
import ApiError from '../utils/ApiError.js';

// Runs a list of express-validator rules, then either:
// - stops the request with a 400 "Invalid input" error and an `errors`
//   object that maps each invalid field to its message, or
// - stores only the validated fields in req.validated and continues.
//
// Usage in a route file:
//   router.post('/clubs/proposals', validate(createClubRules), clubController.propose);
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
      return next(ApiError.validation(toErrorMap(result)));
    }

    req.validated = {
      body: matchedData(req, { locations: ['body'] }),
      params: matchedData(req, { locations: ['params'] }),
      query: matchedData(req, { locations: ['query'] }),
    };
    return next();
  };
}

// { email: 'A valid KFUPM email is required', password: '...' }
// For list items the field is named like "courses[0]".
function toErrorMap(result) {
  const errors = {};
  for (const error of result.array()) {
    if (!(error.path in errors)) {
      errors[error.path] = error.msg;
    }
  }
  return errors;
}
