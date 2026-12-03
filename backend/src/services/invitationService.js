import Invitation from '../models/Invitation.js';
import User from '../models/User.js';
import Club from '../models/Club.js';
import Activity from '../models/Activity.js';
import { checkExists } from '../utils/dbValidation.js';

// get received invitations
async function getInvitations(userId) {
  return await Invitation.find({
    receiverId: userId
  }).sort({ createdAt: -1 }).exec();
}

// create invitation
async function createInvitation(senderId, data) {
  await checkExists(User, senderId);
  await checkExists(User, data.receiverId);

  if (senderId.toString() === data.receiverId.toString()) {
    throw new Error('Cannot invite yourself');
  }

  // check club and activity
  if (data.clubId) {
    await checkExists(Club, data.clubId);
  }

  if (data.activityId) {
    await checkExists(Activity, data.activityId);
  }

  // check for duplicate pending invitations
  const existing = await Invitation.findOne({
    senderId: senderId,
    receiverId: data.receiverId,
    type: data.type,
    title: data.title,
    clubId: data.clubId || null,
    activityId: data.activityId || null,
    dateTime: data.dateTime || null,
    status: 'pending'
  }).exec();

  if (existing) {
    throw new Error('Invitation already exists');
  }

  const invitation = new Invitation({
    senderId: senderId,
    receiverId: data.receiverId,
    type: data.type,
    activityId: data.activityId,
    clubId: data.clubId,
    title: data.title,
    dateTime: data.dateTime,
    location: data.location
  });

  return await invitation.save();
}

// accept invitation
async function acceptInvitation(id, userId) {
  return await Invitation.findOneAndUpdate(
    {
      _id: id,
      receiverId: userId,
      status: 'pending'
    },
    { $set: { status: 'accepted' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// decline invitation
async function declineInvitation(id, userId) {
  return await Invitation.findOneAndUpdate(
    {
      _id: id,
      receiverId: userId,
      status: 'pending'
    },
    { $set: { status: 'declined' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

export {
  getInvitations,
  createInvitation,
  acceptInvitation,
  declineInvitation
};