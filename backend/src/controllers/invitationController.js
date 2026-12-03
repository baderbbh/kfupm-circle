import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { toItem } from '../utils/serializers.js';
import { canManageClub } from '../middleware/clubAccess.js';
import { populateUsers, userRef } from './helpers.js';
import {
  getInvitations,
  createInvitation,
  acceptInvitation,
  declineInvitation,
} from '../services/invitationService.js';
import { getClubById } from '../services/clubService.js';
import { getActivityById } from '../services/activityService.js';

function toInvitation(invitation) {
  const { senderId, receiverId, ...rest } = toItem(invitation);
  return {
    ...rest,
    sender: userRef(invitation.senderId),
    receiverId: (invitation.receiverId?._id ?? invitation.receiverId).toString(),
  };
}

// GET /api/invitations (received)
export async function listInvitations(req, res) {
  const invitations = await populateUsers(await getInvitations(req.user._id), ['senderId']);
  sendSuccess(res, { data: invitations.map(toInvitation), meta: { total: invitations.length } });
}

// POST /api/invitations
export async function sendInvitation(req, res) {
  const data = req.validated.body;

  // Club invitations can only be sent by that club's manager.
  if (data.type === 'club') {
    const club = await getClubById(data.clubId);
    if (!club || club.status !== 'approved') {
      throw ApiError.notFound('Club not found');
    }
    if (!canManageClub(req.user, club)) {
      throw ApiError.forbidden('Only the manager of this club can send club invitations');
    }
  }

  // Event and companion invitations must be for an active activity.
  if (data.activityId) {
    const activity = await getActivityById(data.activityId);
    if (!activity || activity.status !== 'active') {
      throw ApiError.notFound('Activity not found');
    }
  }

  const invitation = await createInvitation(req.user._id, data);
  await populateUsers([invitation], ['senderId']);
  sendCreated(res, { message: 'Invitation sent', data: toInvitation(invitation) });
}

// PATCH /api/invitations/:id/accept and /decline (only the receiver)
export function decideInvitation(decision) {
  const action = decision === 'accept' ? acceptInvitation : declineInvitation;
  return async (req, res) => {
    const invitation = await action(req.validated.params.id, req.user._id);
    if (!invitation) {
      throw ApiError.notFound('Pending invitation not found');
    }
    await populateUsers([invitation], ['senderId']);
    sendSuccess(res, {
      message: decision === 'accept' ? 'Invitation accepted' : 'Invitation declined',
      data: toInvitation(invitation),
    });
  };
}
