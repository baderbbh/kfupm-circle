import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { toItem } from '../utils/serializers.js';
import { canManageClub } from '../middleware/clubAccess.js';
import { populateUsers, userRef, sameId } from './helpers.js';
import {
  getClubs,
  getClubById,
  createClubProposal,
  updateClub,
} from '../services/clubService.js';
import {
  requestMembership,
  getMembershipRequests,
  approveMembership,
  rejectMembership,
  getClubMembers,
} from '../services/membershipService.js';
import { getAnnouncements, createAnnouncement } from '../services/announcementService.js';

function toMembership(membership) {
  return {
    id: membership._id.toString(),
    status: membership.status,
    user: userRef(membership.userId),
    createdAt: membership.createdAt,
    updatedAt: membership.updatedAt,
  };
}

function toAnnouncement(announcement) {
  const { authorId, ...rest } = toItem(announcement);
  return { ...rest, author: userRef(announcement.authorId) };
}

// Pending and rejected clubs are visible only to admins, the student who
// proposed them, and their manager.
function canSeeClub(user, club) {
  return club.status === 'approved' || sameId(club.createdBy, user._id) || canManageClub(user, club);
}

// GET /api/clubs?search=
export async function listClubs(req, res) {
  let clubs = await getClubs();
  const { search } = req.validated.query;

  if (search) {
    const term = search.toLowerCase();
    clubs = clubs.filter((club) =>
      club.name.toLowerCase().includes(term) ||
      club.description.toLowerCase().includes(term) ||
      club.interests.some((interest) => interest.toLowerCase().includes(term)));
  }

  sendSuccess(res, { data: clubs.map(toItem), meta: { total: clubs.length } });
}

// GET /api/clubs/:id
export async function getClub(req, res) {
  const club = await getClubById(req.validated.params.id);
  if (!club || !canSeeClub(req.user, club)) {
    throw ApiError.notFound('Club not found');
  }
  sendSuccess(res, { data: toItem(club) });
}

// POST /api/clubs
export async function proposeClub(req, res) {
  const club = await createClubProposal(req.user._id, req.validated.body);
  sendCreated(res, {
    message: 'Club proposal submitted. An admin will review it',
    data: toItem(club),
  });
}

// PATCH /api/clubs/:id (club manager or admin)
export async function editClub(req, res) {
  const club = await updateClub(req.club._id, req.validated.body);
  sendSuccess(res, { message: 'Club updated', data: toItem(club) });
}

// POST /api/clubs/:id/membership
export async function joinClub(req, res) {
  const membership = await requestMembership(req.validated.params.id, req.user._id);
  sendCreated(res, { message: 'Membership request sent', data: toItem(membership) });
}

// GET /api/clubs/:id/members
export async function listMembers(req, res) {
  const club = await getClubById(req.validated.params.id);
  if (!club || !canSeeClub(req.user, club)) {
    throw ApiError.notFound('Club not found');
  }
  const members = await populateUsers(await getClubMembers(club._id), ['userId']);
  sendSuccess(res, { data: members.map(toMembership), meta: { total: members.length } });
}

// GET /api/clubs/:id/requests (club manager or admin)
export async function listMembershipRequests(req, res) {
  const requests = await populateUsers(await getMembershipRequests(req.club._id), ['userId']);
  sendSuccess(res, { data: requests.map(toMembership), meta: { total: requests.length } });
}

// PATCH /api/clubs/:id/requests/:requestId/approve and /reject (club manager or admin)
export function decideMembership(decision) {
  const action = decision === 'approve' ? approveMembership : rejectMembership;
  return async (req, res) => {
    const membership = await action(req.club._id, req.validated.params.requestId);
    if (!membership) {
      throw ApiError.notFound('Pending membership request not found');
    }
    await populateUsers([membership], ['userId']);
    sendSuccess(res, {
      message: decision === 'approve' ? 'Member approved' : 'Request rejected',
      data: toMembership(membership),
    });
  };
}

// GET /api/clubs/:id/announcements
export async function listAnnouncements(req, res) {
  const club = await getClubById(req.validated.params.id);
  if (!club || !canSeeClub(req.user, club)) {
    throw ApiError.notFound('Club not found');
  }
  const announcements = await populateUsers(await getAnnouncements(club._id), ['authorId']);
  sendSuccess(res, { data: announcements.map(toAnnouncement), meta: { total: announcements.length } });
}

// POST /api/clubs/:id/announcements (club manager or admin)
export async function publishAnnouncement(req, res) {
  if (req.club.status !== 'approved') {
    throw ApiError.conflict('Announcements can only be published for approved clubs');
  }
  const announcement = await createAnnouncement(req.club._id, req.user._id, req.validated.body);
  await populateUsers([announcement], ['authorId']);
  sendCreated(res, { message: 'Announcement published', data: toAnnouncement(announcement) });
}
