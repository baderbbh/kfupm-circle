import {
  requiredString,
  optionalString,
  objectIdParam,
  objectIdField,
  requiredDate,
  optionalDate,
} from './common.js';

// POST /api/activities
export const createActivityRules = [
  objectIdField('clubId'),
  requiredString('title', { min: 3, max: 120 }),
  requiredString('description', { max: 1000 }),
  ...requiredDate('dateTime', { future: true }),
  requiredString('location', { max: 120 }),
];

// PATCH /api/activities/:id
export const updateActivityRules = [
  objectIdParam('id'),
  optionalString('title', { min: 3, max: 120 }),
  optionalString('description', { min: 1, max: 1000 }),
  optionalDate('dateTime', { future: true }),
  optionalString('location', { min: 1, max: 120 }),
];

export const activityIdRules = [objectIdParam('id')];
