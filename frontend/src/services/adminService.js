import { apiRequest } from "./api";

function buildQuery(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      query.set(key, value);
    }
  });

  const value = query.toString();

  return value ? `?${value}` : "";
}

async function getUsers(filters = {}) {
  return apiRequest(`/admin/students${buildQuery(filters)}`);
}

async function updateUserStatus(studentId, accountStatus) {
  return apiRequest(`/admin/students/${studentId}`, {
    method: "PUT",
    body: JSON.stringify({ accountStatus }),
  });
}

async function updateStudent(studentId, changes) {
  return apiRequest(`/admin/students/${studentId}`, {
    method: "PUT",
    body: JSON.stringify(changes),
  });
}

async function deleteUser(studentId) {
  return apiRequest(`/admin/students/${studentId}`, {
    method: "DELETE",
  });
}

async function getPendingClubs() {
  return apiRequest("/admin/club-proposals");
}

async function approveClub(clubId) {
  return apiRequest(`/admin/club-proposals/${clubId}/approve`, {
    method: "PATCH",
  });
}

async function rejectClub(clubId) {
  return apiRequest(`/admin/club-proposals/${clubId}/reject`, {
    method: "PATCH",
  });
}

async function getAdminActivities() {
  return apiRequest("/admin/activities");
}

async function updateAdminActivity(activityId, activityData) {
  return apiRequest(`/admin/activities/${activityId}`, {
    method: "PUT",
    body: JSON.stringify(activityData),
  });
}

async function deleteAdminActivity(activityId) {
  return apiRequest(`/admin/activities/${activityId}`, {
    method: "DELETE",
  });
}

export {
  getUsers,
  updateUserStatus,
  updateStudent,
  deleteUser,
  getPendingClubs,
  approveClub,
  rejectClub,
  getAdminActivities,
  updateAdminActivity,
  deleteAdminActivity,
};