import { query } from 'express-validator';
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

// GET /api/admin/users?role=&status=
export const listUsersRules = [
  query('role').optional().isIn(['student', 'manager', 'admin'])
    .withMessage('role must be one of: student, manager, admin'),
  query('status').optional().isIn(['active', 'suspended'])
    .withMessage('status must be one of: active, suspended'),
];

// PATCH /api/admin/users/:id/status
export const userStatusRules = [objectIdParam('id'), oneOf('status', ['active', 'suspended'])];

export const userIdRules = [objectIdParam('id')];

export const clubDecisionRules = [objectIdParam('id')];
