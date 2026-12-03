import { body, param, query } from 'express-validator';

// Reusable rules shared by the resource validators.
// Each resource gets its own file in this folder (auth.js, clubs.js, ...)
// that combines these with its own field rules, for example:
//
//   export const createClubRules = [
//     requiredString('name', { max: 80 }),
//     optionalString('description', { max: 1000 }),
//   ];

// Route parameter that must be a MongoDB ObjectId, e.g. /clubs/:id
export const objectIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage(`${name} must be a valid id`);

// Body field that must be a MongoDB ObjectId
export const objectIdField = (name) =>
  body(name).isMongoId().withMessage(`${name} must be a valid id`);

// Required text field, trimmed, with a length range
export const requiredString = (name, { min = 1, max = 200 } = {}) =>
  body(name)
    .exists({ values: 'falsy' })
    .withMessage(`${name} is required`)
    .bail()
    .isString()
    .withMessage(`${name} must be text`)
    .bail()
    .trim()
    .isLength({ min, max })
    .withMessage(`${name} must be between ${min} and ${max} characters`);

// Optional text field, only checked when it is sent
export const optionalString = (name, { min = 0, max = 200 } = {}) =>
  body(name)
    .optional()
    .isString()
    .withMessage(`${name} must be text`)
    .bail()
    .trim()
    .isLength({ min, max })
    .withMessage(
      min > 0
        ? `${name} must be between ${min} and ${max} characters`
        : `${name} must be at most ${max} characters`,
    );

// Required value from a fixed list, e.g. oneOf('type', ['major', 'course'])
export const oneOf = (name, values, location = body) =>
  location(name)
    .exists({ values: 'falsy' })
    .withMessage(`${name} is required`)
    .bail()
    .isIn(values)
    .withMessage(`${name} must be one of: ${values.join(', ')}`);

// Optional date in ISO 8601 format, e.g. 2026-12-20T18:00:00+03:00,
// converted to a Date. With future: true it must be later than now.
export const optionalDate = (name, { future = false } = {}) => {
  let rule = body(name)
    .optional()
    .isISO8601()
    .withMessage(`${name} must be a date, e.g. 2026-12-20T18:00:00+03:00`)
    .bail()
    .toDate();
  if (future) {
    rule = rule
      .custom((value) => value.getTime() > Date.now())
      .withMessage(`${name} must be in the future`);
  }
  return rule;
};

// Required date, same format as optionalDate
export const requiredDate = (name, options) => [
  body(name).exists({ values: 'falsy' }).withMessage(`${name} is required`),
  optionalDate(name, options),
];

// KFUPM email address, e.g. s202535350@kfupm.edu.sa
export const kfupmEmail = (name = 'email') =>
  body(name)
    .exists({ values: 'falsy' })
    .withMessage(`${name} is required`)
    .bail()
    .isEmail()
    .withMessage(`${name} must be a valid email`)
    .bail()
    .normalizeEmail({ gmail_remove_dots: false })
    .matches(/@kfupm\.edu\.sa$/i)
    .withMessage(`${name} must be a KFUPM email (@kfupm.edu.sa)`);

// Optional list of short strings, such as courses or interests
export const stringArray = (name, { maxItems = 20, maxLength = 60 } = {}) => [
  body(name)
    .optional()
    .isArray({ max: maxItems })
    .withMessage(`${name} must be a list of at most ${maxItems} items`),
  body(`${name}.*`)
    .isString()
    .withMessage(`Each item in ${name} must be text`)
    .bail()
    .trim()
    .isLength({ min: 1, max: maxLength })
    .withMessage(`Each item in ${name} must be between 1 and ${maxLength} characters`),
];

// ?page=1&limit=20 for list endpoints, converted to numbers
export const paginationQuery = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be 1 or more').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),
];

// ?search=... for list endpoints
export const searchQuery = query('search')
  .optional()
  .isString()
  .trim()
  .isLength({ max: 100 })
  .withMessage('search must be at most 100 characters');
