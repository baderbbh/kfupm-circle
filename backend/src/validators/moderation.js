import { body, query } from 'express-validator';
import { requiredString, optionalString, objectIdParam, objectIdField, oneOf } from './common.js';

// POST /api/reports
export const createReportRules = [
  oneOf('targetType', ['user', 'club', 'activity']),
  objectIdField('targetId'),
  requiredString('reason', { min: 3, max: 200 }),
  optionalString('details', { max: 1000 }),
];

// PATCH /api/admin/reports/:id/resolve and /dismiss
export const reportDecisionRules = [objectIdParam('id'), optionalString('decisionNote', { max: 500 })];

// GET /api/admin/students?status=
export const listStudentsRules = [
  query('status').optional().isIn(['active', 'suspended'])
    .withMessage('status must be one of: active, suspended'),
];

// PUT /api/admin/students/:id (only the fields that are sent change)
export const updateStudentRules = [
  objectIdParam('id'),
  optionalString('name', { min: 2, max: 80 }),
  body('accountStatus').optional().isIn(['active', 'suspended'])
    .withMessage('accountStatus must be one of: active, suspended'),
];

export const studentIdRules = [objectIdParam('id')];

// /api/admin/club-proposals/:id/approve and /reject
export const clubDecisionRules = [objectIdParam('id')];

// DELETE /api/admin/activities/:id
export const activityIdRules = [objectIdParam('id')];
