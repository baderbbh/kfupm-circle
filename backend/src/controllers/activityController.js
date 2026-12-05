import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { toItem, toStudent } from '../utils/serializers.js';
import { populateUsers, toInvitation, sameId } from './helpers.js';
import { createInvitation } from '../services/invitationService.js';
import {
  getActivities,
  getActivityById,
  createActivity,
  updateActivity,
  cancelActivity,
  markEventInterest,
  getInterestedStudents,
  findCompanions,
} from '../services/activityService.js';

async function findVisibleActivity(id) {
  const activity = await getActivityById(id);
  if (!activity || activity.status === 'removed') {
    throw ApiError.notFound('Activity not found');
  }
  return activity;
}

// GET /api/activities
export async function listActivities(req, res) {
  const activities = await getActivities();
  sendSuccess(res, { data: activities.map(toItem) });
}

// GET /api/activities/:id
export async function getActivity(req, res) {
  const activity = await findVisibleActivity(req.validated.params.id);
  sendSuccess(res, { data: toItem(activity) });
}

// POST /api/clubs/:clubId/activities (club manager or admin)
export async function addActivity(req, res) {
  if (req.club.status !== 'approved') {
    throw ApiError.conflict('Activities can only be added to approved clubs');
  }
  const activity = await createActivity(req.club._id, req.validated.body);
  sendCreated(res, { message: 'Activity created', data: toItem(activity) });
}

// PUT /api/activities/:id (club manager or admin) and PUT /api/admin/activities/:id
export async function editActivity(req, res) {
  if (req.activity.status !== 'active') {
    throw ApiError.conflict('Only active activities can be edited');
  }
  const activity = await updateActivity(req.activity._id, req.validated.body);
  sendSuccess(res, { message: 'Activity updated', data: toItem(activity) });
}

// PATCH /api/activities/:id/cancel (club manager or admin)
export async function cancelOneActivity(req, res) {
  const activity = await cancelActivity(req.activity._id);
  if (!activity) {
    throw ApiError.conflict('Only active activities can be cancelled');
  }
  sendSuccess(res, { message: 'Activity cancelled', data: toItem(activity) });
}

// POST /api/activities/:id/interest
// Safe to repeat: marking interest twice keeps a single record.
export async function markInterest(req, res) {
  const interest = await markEventInterest(req.validated.params.id, req.user._id);
  sendSuccess(res, { message: 'Marked as interested', data: toItem(interest) });
}

// GET /api/activities/:id/interested
// All students who marked interest, including the signed-in user, so the
// front end can tell whether the user has already marked interest.
export async function listInterested(req, res) {
  await findVisibleActivity(req.validated.params.id);
  const students = await getInterestedStudents(req.validated.params.id);
  sendSuccess(res, { data: students.map(toStudent) });
}

// GET /api/activities/:id/companions
export async function listCompanions(req, res) {
  await findVisibleActivity(req.validated.params.id);
  const students = await findCompanions(req.validated.params.id, req.user._id);
  sendSuccess(res, { data: students.map(toStudent) });
}

// POST /api/activities/:id/companions/:studentId/invite
// Invites another student who is going to the same activity. Both students
// must have marked interest in it.
export async function inviteCompanion(req, res) {
  const { id, studentId } = req.validated.params;
  const activity = await findVisibleActivity(id);
  if (activity.status !== 'active') {
    throw ApiError.conflict('This activity is no longer active');
  }

  const interested = await getInterestedStudents(id);
  if (!interested.some((student) => sameId(student.user._id, req.user._id))) {
    throw ApiError.badRequest('Mark your interest in this activity before inviting companions');
  }
  if (!interested.some((student) => sameId(student.user._id, studentId))) {
    throw ApiError.notFound('This student is not going to this activity');
  }

  const invitation = await createInvitation(req.user._id, {
    receiverId: studentId,
    type: 'companion',
    activityId: activity._id,
    title: req.validated.body.title || `Join me at ${activity.title}`,
    dateTime: activity.dateTime,
    location: activity.location,
  });
  await populateUsers([invitation], ['senderId']);
  sendCreated(res, { message: 'Invitation sent', data: toInvitation(invitation) });
}
