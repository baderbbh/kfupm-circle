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

// POST /api/admin/categories
export const createCategoryRules = [oneOf('type', CATEGORY_TYPES), requiredString('name', { max: 80 })];

// PUT /api/admin/categories/:id
export const updateCategoryRules = [objectIdParam('id'), requiredString('name', { max: 80 })];

export const categoryIdRules = [objectIdParam('id')];
