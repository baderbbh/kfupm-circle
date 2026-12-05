import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { requireClubManager } from '../middleware/clubAccess.js';
import {
  listClubsRules,
  createClubRules,
  updateClubRules,
  clubIdRules,
  membershipRequestRules,
  createAnnouncementRules,
} from '../validators/club.js';
import { createActivityRules } from '../validators/activity.js';
import * as clubs from '../controllers/clubController.js';
import * as activities from '../controllers/activityController.js';

const router = Router();

router.use(authenticate);

// Clubs
router.get('/', validate(listClubsRules), clubs.listClubs);
router.post('/proposals', requireRole('student'), validate(createClubRules), clubs.proposeClub);
router.get('/:id', validate(clubIdRules), clubs.getClub);
router.put('/:id', validate(updateClubRules), requireClubManager('id'), clubs.editClub);

// Memberships
router.post('/:id/membership', requireRole('student'), validate(clubIdRules), clubs.joinClub);
router.get('/:id/membership-requests', validate(clubIdRules), requireClubManager('id'), clubs.listMembershipRequests);
router.patch(
  '/:clubId/membership-requests/:requestId/approve',
  validate(membershipRequestRules),
  requireClubManager('clubId'),
  clubs.decideMembership('approve'),
);
router.patch(
  '/:clubId/membership-requests/:requestId/reject',
  validate(membershipRequestRules),
  requireClubManager('clubId'),
  clubs.decideMembership('reject'),
);
router.get('/:id/members', validate(clubIdRules), clubs.listMembers);

// Announcements
router.get('/:id/announcements', validate(clubIdRules), clubs.listAnnouncements);
router.post(
  '/:id/announcements',
  validate(createAnnouncementRules),
  requireClubManager('id'),
  clubs.publishAnnouncement,
);

// Activities of a club
router.post(
  '/:clubId/activities',
  validate(createActivityRules),
  requireClubManager('clubId'),
  activities.addActivity,
);

export default router;
