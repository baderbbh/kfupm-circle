import {
  requiredString,
  optionalString,
  objectIdParam,
  requiredDate,
  optionalDate,
} from './common.js';

// POST /api/clubs/:clubId/activities
export const createActivityRules = [
  objectIdParam('clubId'),
  requiredString('title', { min: 3, max: 120 }),
  requiredString('description', { max: 1000 }),
  ...requiredDate('dateTime', { future: true }),
  requiredString('location', { max: 120 }),
];

// PUT /api/activities/:id and /api/admin/activities/:id
// (only the fields that are sent change)
export const updateActivityRules = [
  objectIdParam('id'),
  optionalString('title', { min: 3, max: 120 }),
  optionalString('description', { min: 1, max: 1000 }),
  optionalDate('dateTime', { future: true }),
  optionalString('location', { min: 1, max: 120 }),
];

export const activityIdRules = [objectIdParam('id')];

// POST /api/activities/:id/companions/:studentId/invite
export const companionInviteRules = [
  objectIdParam('id'),
  objectIdParam('studentId'),
  optionalString('title', { min: 3, max: 120 }),
];
