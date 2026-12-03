import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  listCategoriesRules,
  createCategoryRules,
  updateCategoryRules,
  categoryIdRules,
} from '../validators/category.js';
import * as categories from '../controllers/categoryController.js';

const router = Router();
const adminOnly = [authenticate, requireRole('admin')];

// Public, so the sign-up and profile setup pages can load majors, courses, and interests
router.get('/', validate(listCategoriesRules), categories.listCategories);

router.post('/', adminOnly, validate(createCategoryRules), categories.addCategory);
router.patch('/:id', adminOnly, validate(updateCategoryRules), categories.renameCategory);
router.delete('/:id', adminOnly, validate(categoryIdRules), categories.removeCategory);

export default router;
