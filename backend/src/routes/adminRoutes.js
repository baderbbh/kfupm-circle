import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { requireActivityManager } from '../middleware/clubAccess.js';
import {
  reportDecisionRules,
  listStudentsRules,
  updateStudentRules,
  studentIdRules,
  clubDecisionRules,
  activityIdRules,
} from '../validators/moderation.js';
import { createCategoryRules, updateCategoryRules, categoryIdRules } from '../validators/category.js';
import { updateActivityRules } from '../validators/activity.js';
import * as moderation from '../controllers/moderationController.js';
import * as categories from '../controllers/categoryController.js';
import * as activities from '../controllers/activityController.js';

// Admin accounts only.
const router = Router();

router.use(authenticate, requireRole('admin'));

// Reports
router.get('/reports', moderation.listReports);
router.patch('/reports/:id/resolve', validate(reportDecisionRules), moderation.decideReport('resolve'));
router.patch('/reports/:id/dismiss', validate(reportDecisionRules), moderation.decideReport('dismiss'));

// Students
router.get('/students', validate(listStudentsRules), moderation.listStudents);
router.put('/students/:id', validate(updateStudentRules), moderation.updateStudent);
router.delete('/students/:id', validate(studentIdRules), moderation.removeStudent);

// Club proposals
router.get('/club-proposals', moderation.listClubProposals);
router.patch('/club-proposals/:id/approve', validate(clubDecisionRules), moderation.decideClub('approve'));
router.patch('/club-proposals/:id/reject', validate(clubDecisionRules), moderation.decideClub('reject'));

// Categories
router.post('/categories', validate(createCategoryRules), categories.addCategory);
router.put('/categories/:id', validate(updateCategoryRules), categories.renameCategory);
router.delete('/categories/:id', validate(categoryIdRules), categories.removeCategory);

// Activities
router.get('/activities', moderation.listAllActivities);
router.put('/activities/:id', validate(updateActivityRules), requireActivityManager(), activities.editActivity);
router.delete('/activities/:id', validate(activityIdRules), moderation.removeOneActivity);

export default router;
