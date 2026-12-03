import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { createProfileRules, updateProfileRules } from '../validators/profile.js';
import * as profiles from '../controllers/profileController.js';

// The signed-in student's own profile
const router = Router();

router.use(authenticate, requireRole('student'));

router.get('/', profiles.getMyProfile);
router.post('/', validate(createProfileRules), profiles.createMyProfile);
router.patch('/', validate(updateProfileRules), profiles.updateMyProfile);

export default router;
