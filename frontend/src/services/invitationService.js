import { apiRequest } from "./api";

async function getInvitations() {
  return apiRequest("/invitations");
}

async function createInvitation(invitationData) {
  return apiRequest("/invitations", {
    method: "POST",
    body: JSON.stringify(invitationData),
  });
}

async function acceptInvitation(invitationId) {
  return apiRequest(`/invitations/${invitationId}/accept`, {
    method: "PATCH",
  });
}

async function declineInvitation(invitationId) {
  return apiRequest(`/invitations/${invitationId}/decline`, {
    method: "PATCH",
  });
}

export {
  getInvitations,
  createInvitation,
  acceptInvitation,
  declineInvitation,
};