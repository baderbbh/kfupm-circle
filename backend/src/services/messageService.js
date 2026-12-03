import Message from '../models/Message.js';
import User from '../models/User.js';
import { checkExists } from '../utils/dbValidation.js';

// get messages between two users
async function getConversation(userId, studentId) {
  await checkExists(User, userId);
  await checkExists(User, studentId);

  return await Message.find({
    $or: [
      { senderId: userId, receiverId: studentId },
      { senderId: studentId, receiverId: userId }
    ]
  }).sort({ createdAt: 1 }).exec();
}

// send a message
async function sendMessage(senderId, receiverId, content) {
  await checkExists(User, senderId);
  await checkExists(User, receiverId);

  if (senderId.toString() === receiverId.toString()) {
    throw new Error('Cannot send a message to yourself');
  }

  const message = new Message({
    senderId: senderId,
    receiverId: receiverId,
    content: content
  });

  return await message.save();
}

export {
  getConversation,
  sendMessage
};