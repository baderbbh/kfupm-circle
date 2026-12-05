import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { requireActivityManager } from '../middleware/clubAccess.js';
import { updateActivityRules, activityIdRules, companionInviteRules } from '../validators/activity.js';
import * as activities from '../controllers/activityController.js';

// New activities are created under /api/clubs/:clubId/activities.
const router = Router();

router.use(authenticate);

router.get('/', activities.listActivities);
router.get('/:id', validate(activityIdRules), activities.getActivity);
router.put('/:id', validate(updateActivityRules), requireActivityManager(), activities.editActivity);
router.patch('/:id/cancel', validate(activityIdRules), requireActivityManager(), activities.cancelOneActivity);
router.post('/:id/interest', requireRole('student'), validate(activityIdRules), activities.markInterest);
router.get('/:id/interested', validate(activityIdRules), activities.listInterested);

// Companion matching
router.get('/:id/companions', requireRole('student'), validate(activityIdRules), activities.listCompanions);
router.post(
  '/:id/companions/:studentId/invite',
  requireRole('student'),
  validate(companionInviteRules),
  activities.inviteCompanion,
);

export default router;
