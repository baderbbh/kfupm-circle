import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { toItem, toAdminUser } from '../utils/serializers.js';
import { populateUsers, userRef, sameId } from './helpers.js';
import { createReport, getReports, resolveReport, dismissReport } from '../services/reportService.js';
import { updateUserStatus, deleteUser } from '../services/userService.js';
import { getClubById, approveClub, rejectClub } from '../services/clubService.js';
import { getUsers, getPendingClubs } from '../services/adminService.js';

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
  sendSuccess(res, { data: reports.map(toReport), meta: { total: reports.length } });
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

// GET /api/admin/users?role=&status=
export async function listUsers(req, res) {
  const users = await getUsers(req.validated.query);
  sendSuccess(res, { data: users.map(toAdminUser), meta: { total: users.length } });
}

// PATCH /api/admin/users/:id/status
export async function changeUserStatus(req, res) {
  const { id } = req.validated.params;
  if (sameId(id, req.user._id)) {
    throw ApiError.badRequest('Cannot change the status of your own account');
  }
  const user = await updateUserStatus(id, req.validated.body.status);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  sendSuccess(res, {
    message: user.accountStatus === 'suspended' ? 'Account suspended' : 'Account reactivated',
    data: toAdminUser(user),
  });
}

// DELETE /api/admin/users/:id
export async function removeUser(req, res) {
  const { id } = req.validated.params;
  if (sameId(id, req.user._id)) {
    throw ApiError.badRequest('Cannot delete your own account');
  }
  const user = await deleteUser(id);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  sendSuccess(res, { message: 'Account deleted', data: toAdminUser(user) });
}

// GET /api/admin/clubs/pending
export async function listPendingClubs(req, res) {
  const clubs = await getPendingClubs();
  sendSuccess(res, { data: clubs.map(toItem), meta: { total: clubs.length } });
}

// PATCH /api/admin/clubs/:id/approve and /reject
export function decideClub(decision) {
  const action = decision === 'approve' ? approveClub : rejectClub;
  return async (req, res) => {
    const { id } = req.validated.params;
    if (!(await getClubById(id))) {
      throw ApiError.notFound('Club not found');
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
