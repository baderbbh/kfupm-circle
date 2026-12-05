import { apiRequest } from "./api";

async function getConnections() {
  return apiRequest("/connections");
}

async function getConnectionRequests() {
  return apiRequest("/connections/requests");
}

async function sendConnectionRequest(studentId) {
  return apiRequest(`/connections/${studentId}`, {
    method: "POST",
  });
}

async function acceptConnection(connectionId) {
  return apiRequest(
    `/connections/${connectionId}/accept`,
    {
      method: "PATCH",
    }
  );
}

async function rejectConnection(connectionId) {
  return apiRequest(
    `/connections/${connectionId}/reject`,
    {
      method: "PATCH",
    }
  );
}

export {
  getConnections,
  getConnectionRequests,
  sendConnectionRequest,
  acceptConnection,
  rejectConnection,
};