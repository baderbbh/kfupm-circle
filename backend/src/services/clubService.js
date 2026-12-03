import Club from '../models/Club.js';
import User from '../models/User.js';
import { checkExists } from '../utils/dbValidation.js';

// get all approved clubs
async function getClubs() {
  return await Club.find({
    status: 'approved'
  }).exec();
}

// get club by id
async function getClubById(id) {
  return await Club.findById(id).exec();
}

// create club proposal
async function createClubProposal(userId, data) {
  await checkExists(User, userId);

  const club = new Club({
    name: data.name,
    description: data.description,
    interests: data.interests,
    contactEmail: data.contactEmail,
    createdBy: userId
  });

  return await club.save();
}

// update club information
async function updateClub(id, data) {
  return await Club.findByIdAndUpdate(
    id,
    {
      $set: {
        name: data.name,
        description: data.description,
        interests: data.interests,
        contactEmail: data.contactEmail
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// approve club
async function approveClub(id) {
  return await Club.findOneAndUpdate(
    { _id: id, status: 'pending' },
    { $set: { status: 'approved' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// reject club
async function rejectClub(id) {
  return await Club.findOneAndUpdate(
    { _id: id, status: 'pending' },
    { $set: { status: 'rejected' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

export {
  getClubs,
  getClubById,
  createClubProposal,
  updateClub,
  approveClub,
  rejectClub
};