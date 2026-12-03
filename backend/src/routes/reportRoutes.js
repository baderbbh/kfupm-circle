import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { createReportRules } from '../validators/moderation.js';
import * as moderation from '../controllers/moderationController.js';

// Any signed-in user can report a student, club, or activity
const router = Router();

router.post('/', authenticate, validate(createReportRules), moderation.submitReport);

export default router;
