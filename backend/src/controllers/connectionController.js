import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { populateUsers, userRef, sameId } from './helpers.js';
import {
  sendConnectionRequest,
  getConnections,
  getConnectionRequests,
  acceptConnection,
  rejectConnection,
} from '../services/connectionService.js';

// A connection as seen by the signed-in user: "student" is the other person.
function toConnection(connection, myId) {
  const other = sameId(connection.senderId?._id ?? connection.senderId, myId)
    ? connection.receiverId
    : connection.senderId;
  return {
    id: connection._id.toString(),
    status: connection.status,
    direction: sameId(connection.senderId?._id ?? connection.senderId, myId) ? 'outgoing' : 'incoming',
    student: userRef(other),
    createdAt: connection.createdAt,
    updatedAt: connection.updatedAt,
  };
}

// GET /api/connections
export async function listConnections(req, res) {
  const connections = await populateUsers(await getConnections(req.user._id), ['senderId', 'receiverId']);
  sendSuccess(res, {
    data: connections.map((c) => toConnection(c, req.user._id)),
    meta: { total: connections.length },
  });
}

// GET /api/connections/requests
export async function listConnectionRequests(req, res) {
  const requests = await populateUsers(await getConnectionRequests(req.user._id), ['senderId', 'receiverId']);
  sendSuccess(res, {
    data: requests.map((c) => toConnection(c, req.user._id)),
    meta: { total: requests.length },
  });
}

// POST /api/connections
export async function requestConnection(req, res) {
  const connection = await sendConnectionRequest(req.user._id, req.validated.body.receiverId);
  await populateUsers([connection], ['senderId', 'receiverId']);
  sendCreated(res, { message: 'Connection request sent', data: toConnection(connection, req.user._id) });
}

// PATCH /api/connections/:id/accept and /reject (only the receiver)
export function decideConnection(decision) {
  const action = decision === 'accept' ? acceptConnection : rejectConnection;
  return async (req, res) => {
    const connection = await action(req.validated.params.id, req.user._id);
    if (!connection) {
      throw ApiError.notFound('Pending connection request not found');
    }
    await populateUsers([connection], ['senderId', 'receiverId']);
    sendSuccess(res, {
      message: decision === 'accept' ? 'Connection accepted' : 'Request declined',
      data: toConnection(connection, req.user._id),
    });
  };
}
