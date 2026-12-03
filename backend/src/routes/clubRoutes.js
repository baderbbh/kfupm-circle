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
import * as clubs from '../controllers/clubController.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listClubsRules), clubs.listClubs);
router.post('/', requireRole('student'), validate(createClubRules), clubs.proposeClub);
router.get('/:id', validate(clubIdRules), clubs.getClub);
router.patch('/:id', validate(updateClubRules), requireClubManager(), clubs.editClub);

// Membership
router.post('/:id/membership', requireRole('student'), validate(clubIdRules), clubs.joinClub);
router.get('/:id/members', validate(clubIdRules), clubs.listMembers);
router.get('/:id/requests', validate(clubIdRules), requireClubManager(), clubs.listMembershipRequests);
router.patch(
  '/:id/requests/:requestId/approve',
  validate(membershipRequestRules),
  requireClubManager(),
  clubs.decideMembership('approve'),
);
router.patch(
  '/:id/requests/:requestId/reject',
  validate(membershipRequestRules),
  requireClubManager(),
  clubs.decideMembership('reject'),
);

// Announcements
router.get('/:id/announcements', validate(clubIdRules), clubs.listAnnouncements);
router.post(
  '/:id/announcements',
  validate(createAnnouncementRules),
  requireClubManager(),
  clubs.publishAnnouncement,
);

export default router;
