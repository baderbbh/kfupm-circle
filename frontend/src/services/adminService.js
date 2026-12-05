import { apiRequest } from "./api";

function buildQuery(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  });

  const value = query.toString();

  return value ? `?${value}` : "";
}

async function getUsers(filters = {}) {
  return apiRequest(`/admin/users${buildQuery(filters)}`);
}

async function updateUserStatus(userId, status) {
  return apiRequest(`/admin/users/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({
      status,
    }),
  });
}

async function deleteUser(userId) {
  return apiRequest(`/admin/users/${userId}`, {
    method: "DELETE",
  });
}

async function getPendingClubs() {
  return apiRequest("/admin/clubs/pending");
}

async function approveClub(clubId) {
  return apiRequest(`/admin/clubs/${clubId}/approve`, {
    method: "PATCH",
  });
}

async function rejectClub(clubId) {
  return apiRequest(`/admin/clubs/${clubId}/reject`, {
    method: "PATCH",
  });
}

export {
  getUsers,
  updateUserStatus,
  deleteUser,
  getPendingClubs,
  approveClub,
  rejectClub,
};