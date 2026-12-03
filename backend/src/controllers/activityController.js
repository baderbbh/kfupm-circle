import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { toItem, toStudent } from '../utils/serializers.js';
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
  sendSuccess(res, { data: activities.map(toItem), meta: { total: activities.length } });
}

// GET /api/activities/:id
export async function getActivity(req, res) {
  const activity = await findVisibleActivity(req.validated.params.id);
  sendSuccess(res, { data: toItem(activity) });
}

// POST /api/activities (manager of the club in the body, or admin)
export async function addActivity(req, res) {
  if (req.club.status !== 'approved') {
    throw ApiError.conflict('Activities can only be added to approved clubs');
  }
  const { clubId, ...data } = req.validated.body;
  const activity = await createActivity(req.club._id, data);
  sendCreated(res, { message: 'Activity created', data: toItem(activity) });
}

// PATCH /api/activities/:id (club manager or admin)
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
export async function listInterested(req, res) {
  await findVisibleActivity(req.validated.params.id);
  const students = await getInterestedStudents(req.validated.params.id);
  sendSuccess(res, { data: students.map(toStudent), meta: { total: students.length } });
}

// GET /api/activities/:id/companions
export async function listCompanions(req, res) {
  await findVisibleActivity(req.validated.params.id);
  const students = await findCompanions(req.validated.params.id, req.user._id);
  sendSuccess(res, { data: students.map(toStudent), meta: { total: students.length } });
}
