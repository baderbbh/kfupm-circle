import { body, query } from 'express-validator';
import { requiredString, optionalString, stringArray, objectIdParam } from './common.js';

const contactEmail = (optional) => {
  let rule = body('contactEmail');
  rule = optional
    ? rule.optional()
    : rule.exists({ values: 'falsy' }).withMessage('contactEmail is required').bail();
  return rule
    .isEmail()
    .withMessage('contactEmail must be a valid email')
    .bail()
    .normalizeEmail({ gmail_remove_dots: false });
};

// GET /api/clubs?search=
export const listClubsRules = [
  query('search').optional().isString().trim().isLength({ max: 100 }),
];

// POST /api/clubs/proposals (community proposal)
export const createClubRules = [
  requiredString('name', { min: 3, max: 80 }),
  requiredString('description', { min: 10, max: 1000 }),
  ...stringArray('interests', { maxItems: 10, maxLength: 40 }),
  contactEmail(false),
];

// PUT /api/clubs/:id (only the fields that are sent change)
export const updateClubRules = [
  objectIdParam('id'),
  optionalString('name', { min: 3, max: 80 }),
  optionalString('description', { min: 10, max: 1000 }),
  ...stringArray('interests', { maxItems: 10, maxLength: 40 }),
  contactEmail(true),
];

export const clubIdRules = [objectIdParam('id')];

// /api/clubs/:clubId/membership-requests/:requestId/approve and /reject
export const membershipRequestRules = [objectIdParam('clubId'), objectIdParam('requestId')];

// POST /api/clubs/:id/announcements
export const createAnnouncementRules = [
  objectIdParam('id'),
  requiredString('title', { min: 3, max: 120 }),
  requiredString('message', { max: 2000 }),
];
