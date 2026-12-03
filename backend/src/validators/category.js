import { query } from 'express-validator';
import { requiredString, objectIdParam, oneOf } from './common.js';

export const CATEGORY_TYPES = ['major', 'course', 'interest'];

// GET /api/categories?type=course
export const listCategoriesRules = [
  query('type')
    .optional()
    .isIn(CATEGORY_TYPES)
    .withMessage(`type must be one of: ${CATEGORY_TYPES.join(', ')}`),
];

// POST /api/categories
export const createCategoryRules = [oneOf('type', CATEGORY_TYPES), requiredString('name', { max: 80 })];

// PATCH /api/categories/:id
export const updateCategoryRules = [objectIdParam('id'), requiredString('name', { max: 80 })];

export const categoryIdRules = [objectIdParam('id')];
