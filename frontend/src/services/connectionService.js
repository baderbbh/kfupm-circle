import { apiRequest } from "./api";

async function getConnections() {
  return apiRequest("/connections");
}

async function getConnectionRequests() {
  return apiRequest("/connections/requests");
}

async function sendConnectionRequest(receiverId) {
  return apiRequest("/connections", {
    method: "POST",
    body: JSON.stringify({
      receiverId,
    }),
  });
}

async function acceptConnection(connectionId) {
  return apiRequest(`/connections/${connectionId}/accept`, {
    method: "PATCH",
  });
}

async function rejectConnection(connectionId) {
  return apiRequest(`/connections/${connectionId}/reject`, {
    method: "PATCH",
  });
}

export {
  getConnections,
  getConnectionRequests,
  sendConnectionRequest,
  acceptConnection,
  rejectConnection,
};