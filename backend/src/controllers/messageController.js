import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { sameId } from './helpers.js';
import { getConversation, sendMessage } from '../services/messageService.js';
import { getConnections } from '../services/connectionService.js';

function toMessage(message, myId) {
  return {
    id: message._id.toString(),
    senderId: message.senderId.toString(),
    receiverId: message.receiverId.toString(),
    content: message.content,
    fromMe: sameId(message.senderId, myId),
    createdAt: message.createdAt,
  };
}

// Students can only message their accepted connections.
async function ensureConnected(myId, studentId) {
  const connections = await getConnections(myId);
  const connected = connections.some((c) => sameId(c.senderId, studentId) || sameId(c.receiverId, studentId));
  if (!connected) {
    throw ApiError.forbidden('You can only message students you are connected with');
  }
}

// GET /api/messages/:studentId
export async function getMessages(req, res) {
  const { studentId } = req.validated.params;
  await ensureConnected(req.user._id, studentId);
  const messages = await getConversation(req.user._id, studentId);
  sendSuccess(res, {
    data: messages.map((m) => toMessage(m, req.user._id)),
    meta: { total: messages.length },
  });
}

// POST /api/messages/:studentId
export async function postMessage(req, res) {
  const { studentId } = req.validated.params;
  if (sameId(studentId, req.user._id)) {
    throw ApiError.badRequest('Cannot send a message to yourself');
  }
  await ensureConnected(req.user._id, studentId);
  const message = await sendMessage(req.user._id, studentId, req.validated.body.content);
  sendCreated(res, { message: 'Message sent', data: toMessage(message, req.user._id) });
}
