import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { searchStudentsRules, studentIdRules } from '../validators/profile.js';
import * as profiles from '../controllers/profileController.js';

// Other students' profiles: Discover, recommendations, and profile pages
const router = Router();

router.use(authenticate);

router.get('/', validate(searchStudentsRules), profiles.listStudents);
router.get('/recommendations', requireRole('student'), profiles.listRecommendations);
router.get('/:id', validate(studentIdRules), profiles.getStudent);

export default router;
