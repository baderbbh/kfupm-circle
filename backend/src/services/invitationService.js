import Invitation from '../models/Invitation.js';

// get received invitations
async function getInvitations(userId) {
  return await Invitation.find({
    receiverId: userId
  }).sort({ createdAt: -1 }).exec();
}

// create invitation
async function createInvitation(senderId, data) {
  if (senderId.toString() === data.receiverId.toString()) {
    throw new Error('Cannot invite yourself');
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