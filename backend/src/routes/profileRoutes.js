import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { saveProfileRules } from '../validators/profile.js';
import * as profiles from '../controllers/profileController.js';

// The signed-in student's own profile
const router = Router();

router.use(authenticate, requireRole('student'));

router.get('/', profiles.getMyProfile);
router.put('/', validate(saveProfileRules), profiles.saveMyProfile);

export default router;
