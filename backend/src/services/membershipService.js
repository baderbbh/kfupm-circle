import Membership from '../models/Membership.js';
import Club from '../models/Club.js';
import User from '../models/User.js';
import { checkExists } from '../utils/dbValidation.js';

// request to join a club
async function requestMembership(clubId, userId) {
  await checkExists(User, userId);

  const club = await Club.findOne({
    _id: clubId,
    status: 'approved'
  }).exec();

  if (!club) {
    throw new Error('Club not found');
  }

  const existing = await Membership.findOne({
    clubId: clubId,
    userId: userId
  }).exec();

  if (existing) {
    throw new Error('Membership already exists');
  }

  const membership = new Membership({
    clubId: clubId,
    userId: userId
  });

  return await membership.save();
}

// get pending membership requests
async function getMembershipRequests(clubId) {
  await checkExists(Club, clubId);

  return await Membership.find({
    clubId: clubId,
    status: 'pending'
  }).exec();
}

// approve membership
async function approveMembership(clubId, requestId) {
  return await Membership.findOneAndUpdate(
    {
      _id: requestId,
      clubId: clubId,
      status: 'pending'
    },
    { $set: { status: 'approved' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// reject membership
async function rejectMembership(clubId, requestId) {
  return await Membership.findOneAndUpdate(
    {
      _id: requestId,
      clubId: clubId,
      status: 'pending'
    },
    { $set: { status: 'rejected' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// get approved club members
async function getClubMembers(clubId) {
  await checkExists(Club, clubId);

  return await Membership.find({
    clubId: clubId,
    status: 'approved'
  }).exec();
}

export {
  requestMembership,
  getMembershipRequests,
  approveMembership,
  rejectMembership,
  getClubMembers
};