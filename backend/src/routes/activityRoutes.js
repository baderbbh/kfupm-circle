import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { requireClubManagerFromBody, requireActivityManager } from '../middleware/clubAccess.js';
import { createActivityRules, updateActivityRules, activityIdRules } from '../validators/activity.js';
import * as activities from '../controllers/activityController.js';

const router = Router();

router.use(authenticate);

router.get('/', activities.listActivities);
router.post('/', validate(createActivityRules), requireClubManagerFromBody(), activities.addActivity);
router.get('/:id', validate(activityIdRules), activities.getActivity);
router.patch('/:id', validate(updateActivityRules), requireActivityManager(), activities.editActivity);
router.patch('/:id/cancel', validate(activityIdRules), requireActivityManager(), activities.cancelOneActivity);

// Interest and companions
router.post('/:id/interest', requireRole('student'), validate(activityIdRules), activities.markInterest);
router.get('/:id/interested', validate(activityIdRules), activities.listInterested);
router.get('/:id/companions', requireRole('student'), validate(activityIdRules), activities.listCompanions);

export default router;
