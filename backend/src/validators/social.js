import { body } from 'express-validator';
import {
  requiredString,
  optionalString,
  objectIdParam,
  objectIdField,
  optionalDate,
  oneOf,
} from './common.js';

// Connections

// POST /api/connections/:studentId
export const sendConnectionRules = [objectIdParam('studentId')];

export const connectionIdRules = [objectIdParam('id')];

// Messages

// GET /api/messages/:studentId
export const conversationRules = [objectIdParam('studentId')];

// POST /api/messages/:studentId
export const sendMessageRules = [
  objectIdParam('studentId'),
  requiredString('content', { max: 2000 }),
];

// Invitations

export const INVITATION_TYPES = ['personal', 'club', 'event', 'companion'];

// club invitations need a club; event and companion invitations need an activity
const requiredFor = (field, types) =>
  body(field)
    .if(body('type').isIn(types))
    .exists({ values: 'falsy' })
    .withMessage(`${field} is required for ${types.join(' and ')} invitations`)
    .bail()
    .isMongoId()
    .withMessage(`${field} must be a valid id`);

// POST /api/invitations
export const createInvitationRules = [
  objectIdField('receiverId'),
  oneOf('type', INVITATION_TYPES),
  requiredString('title', { min: 3, max: 120 }),
  requiredFor('clubId', ['club']),
  requiredFor('activityId', ['event', 'companion']),
  body('clubId').optional().isMongoId().withMessage('clubId must be a valid id'),
  body('activityId').optional().isMongoId().withMessage('activityId must be a valid id'),
  optionalDate('dateTime', { future: true }),
  optionalString('location', { min: 1, max: 120 }),
];

export const invitationIdRules = [objectIdParam('id')];
