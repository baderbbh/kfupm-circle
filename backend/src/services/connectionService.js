import Connection from '../models/Connection.js';
import User from '../models/User.js';
import { checkExists } from '../utils/dbValidation.js';

// send connection request
async function sendConnectionRequest(senderId, receiverId) {
  await checkExists(User, senderId);
  await checkExists(User, receiverId);

  if (senderId.toString() === receiverId.toString()) {
    throw new Error('Cannot connect with yourself');
  }

  // check for existing connection in both directions
  const existing = await Connection.findOne({
    $or: [
      { senderId: senderId, receiverId: receiverId },
      { senderId: receiverId, receiverId: senderId }
    ]
  }).exec();

  if (existing) {
    throw new Error('Connection already exists');
  }

  const connection = new Connection({
    senderId: senderId,
    receiverId: receiverId
  });

  return await connection.save();
}

// get accepted connections
async function getConnections(userId) {
  return await Connection.find({
    $or: [
      { senderId: userId },
      { receiverId: userId }
    ],
    status: 'accepted'
  }).exec();
}

// get incoming connection requests
async function getConnectionRequests(userId) {
  return await Connection.find({
    receiverId: userId,
    status: 'pending'
  }).exec();
}

// accept connection request
async function acceptConnection(id, userId) {
  return await Connection.findOneAndUpdate(
    {
      _id: id,
      receiverId: userId,
      status: 'pending'
    },
    { $set: { status: 'accepted' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// reject connection request
async function rejectConnection(id, userId) {
  return await Connection.findOneAndUpdate(
    {
      _id: id,
      receiverId: userId,
      status: 'pending'
    },
    { $set: { status: 'rejected' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

export {
  sendConnectionRequest,
  getConnections,
  getConnectionRequests,
  acceptConnection,
  rejectConnection
};