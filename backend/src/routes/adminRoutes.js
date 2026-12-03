import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  reportDecisionRules,
  listUsersRules,
  userStatusRules,
  userIdRules,
  clubDecisionRules,
} from '../validators/moderation.js';
import * as moderation from '../controllers/moderationController.js';

// Reports, accounts, and club approvals. Admin accounts only.
const router = Router();

router.use(authenticate, requireRole('admin'));

// Reports
router.get('/reports', moderation.listReports);
router.patch('/reports/:id/resolve', validate(reportDecisionRules), moderation.decideReport('resolve'));
router.patch('/reports/:id/dismiss', validate(reportDecisionRules), moderation.decideReport('dismiss'));

// Accounts
router.get('/users', validate(listUsersRules), moderation.listUsers);
router.patch('/users/:id/status', validate(userStatusRules), moderation.changeUserStatus);
router.delete('/users/:id', validate(userIdRules), moderation.removeUser);

// Club proposals
router.get('/clubs/pending', moderation.listPendingClubs);
router.patch('/clubs/:id/approve', validate(clubDecisionRules), moderation.decideClub('approve'));
router.patch('/clubs/:id/reject', validate(clubDecisionRules), moderation.decideClub('reject'));

export default router;
