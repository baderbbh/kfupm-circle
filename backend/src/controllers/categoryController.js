import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { toItem } from '../utils/serializers.js';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../services/categoryService.js';

// GET /api/categories?type=
export async function listCategories(req, res) {
  const categories = await getCategories(req.validated.query.type);
  sendSuccess(res, { data: categories.map(toItem), meta: { total: categories.length } });
}

// POST /api/categories
export async function addCategory(req, res) {
  const category = await createCategory(req.validated.body);
  sendCreated(res, { message: 'Category added', data: toItem(category) });
}

// PATCH /api/categories/:id
export async function renameCategory(req, res) {
  const category = await updateCategory(req.validated.params.id, req.validated.body);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  sendSuccess(res, { message: 'Category updated', data: toItem(category) });
}

// DELETE /api/categories/:id
export async function removeCategory(req, res) {
  const category = await deleteCategory(req.validated.params.id);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  sendSuccess(res, { message: 'Category deleted', data: toItem(category) });
}
