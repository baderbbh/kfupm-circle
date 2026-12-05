import { query } from 'express-validator';
import { optionalString, stringArray, objectIdParam } from './common.js';

const profileLists = [
  ...stringArray('courses', { maxItems: 15, maxLength: 20 }),
  ...stringArray('interests', { maxItems: 20, maxLength: 40 }),
  ...stringArray('hobbies', { maxItems: 20, maxLength: 40 }),
  ...stringArray('preferredActivities', { maxItems: 20, maxLength: 40 }),
  optionalString('bio', { max: 500 }),
];

// PUT /api/profile creates the profile (major is then required) or updates
// it (only the fields that are sent change)
export const saveProfileRules = [optionalString('major', { min: 1, max: 100 }), ...profileLists];

const optionalQuery = (name, max = 100) =>
  query(name)
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max })
    .withMessage(`${name} must be between 1 and ${max} characters`);

// GET /api/students?major=&course=&interest=&search=
export const searchStudentsRules = [
  optionalQuery('major'),
  optionalQuery('course', 20),
  optionalQuery('interest', 40),
  optionalQuery('search'),
];

export const studentIdRules = [objectIdParam('id')];
