import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { toItem, toAdminUser } from '../utils/serializers.js';
import { populateUsers, userRef, sameId } from './helpers.js';
import { createReport, getReports, resolveReport, dismissReport } from '../services/reportService.js';
import { deleteUser } from '../services/userService.js';
import { getClubById, approveClub, rejectClub } from '../services/clubService.js';
import {
  getStudents,
  getStudentAccount,
  updateStudentAccount,
  getPendingClubs,
  getAllActivities,
  removeActivity,
} from '../services/adminService.js';

function toReport(report) {
  const { reporterId, resolvedBy, ...rest } = toItem(report);
  return {
    ...rest,
    targetId: report.targetId.toString(),
    reporter: userRef(report.reporterId),
    resolvedBy: userRef(report.resolvedBy),
  };
}

// POST /api/reports (any signed-in user)
export async function submitReport(req, res) {
  const data = req.validated.body;
  if (data.targetType === 'user' && sameId(data.targetId, req.user._id)) {
    throw ApiError.badRequest('Cannot report yourself');
  }
  const report = await createReport(req.user._id, data);
  sendCreated(res, {
    message: 'Report submitted. Only admins can see it',
    data: { id: report._id.toString(), status: report.status, createdAt: report.createdAt },
  });
}

// GET /api/admin/reports
export async function listReports(req, res) {
  const reports = await populateUsers(await getReports(), ['reporterId', 'resolvedBy']);
  sendSuccess(res, { data: reports.map(toReport) });
}

// PATCH /api/admin/reports/:id/resolve and /dismiss
export function decideReport(decision) {
  const action = decision === 'resolve' ? resolveReport : dismissReport;
  return async (req, res) => {
    const { id } = req.validated.params;
    const report = await action(id, req.user._id, req.validated.body.decisionNote);
    if (!report) {
      throw ApiError.notFound('Pending report not found');
    }
    await populateUsers([report], ['reporterId', 'resolvedBy']);
    sendSuccess(res, {
      message: decision === 'resolve' ? 'Report resolved' : 'Report dismissed',
      data: toReport(report),
    });
  };
}

// GET /api/admin/students?status=
export async function listStudents(req, res) {
  const students = await getStudents(req.validated.query.status);
  sendSuccess(res, { data: students.map(toAdminUser) });
}

// PUT /api/admin/students/:id
// Corrects a student's name or suspends / reactivates the account.
export async function updateStudent(req, res) {
  const student = await updateStudentAccount(req.validated.params.id, req.validated.body);
  if (!student) {
    throw ApiError.notFound('Student not found');
  }
  sendSuccess(res, { message: 'Student updated successfully', data: toAdminUser(student) });
}

// DELETE /api/admin/students/:id
export async function removeStudent(req, res) {
  const { id } = req.validated.params;
  if (!(await getStudentAccount(id))) {
    throw ApiError.notFound('Student not found');
  }
  const student = await deleteUser(id);
  sendSuccess(res, { message: 'Student deleted successfully', data: toAdminUser(student) });
}

// GET /api/admin/club-proposals
export async function listClubProposals(req, res) {
  const clubs = await getPendingClubs();
  sendSuccess(res, { data: clubs.map(toItem) });
}

// PATCH /api/admin/club-proposals/:id/approve and /reject
export function decideClub(decision) {
  const action = decision === 'approve' ? approveClub : rejectClub;
  return async (req, res) => {
    const { id } = req.validated.params;
    if (!(await getClubById(id))) {
      throw ApiError.notFound('Club proposal not found');
    }
    const club = await action(id);
    if (!club) {
      throw ApiError.conflict('This club proposal has already been reviewed');
    }
    sendSuccess(res, {
      message: decision === 'approve' ? 'Club approved' : 'Club rejected',
      data: toItem(club),
    });
  };
}

// GET /api/admin/activities
export async function listAllActivities(req, res) {
  const activities = await getAllActivities();
  sendSuccess(res, { data: activities.map(toItem) });
}

// DELETE /api/admin/activities/:id
// Removes the activity from student views (status "removed").
export async function removeOneActivity(req, res) {
  const activity = await removeActivity(req.validated.params.id);
  if (!activity) {
    throw ApiError.notFound('Activity not found');
  }
  sendSuccess(res, { message: 'Activity removed successfully', data: toItem(activity) });
}
