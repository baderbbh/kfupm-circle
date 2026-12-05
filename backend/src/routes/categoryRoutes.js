import { Router } from 'express';
import validate from '../middleware/validate.js';
import { listCategoriesRules } from '../validators/category.js';
import * as categories from '../controllers/categoryController.js';

// Public, so the sign-up and profile setup pages can load majors, courses,
// and interests. Admins change categories under /api/admin/categories.
const router = Router();

router.get('/', validate(listCategoriesRules), categories.listCategories);

export default router;
