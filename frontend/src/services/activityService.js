import { apiRequest } from "./api";

async function getActivities() {
  return apiRequest("/activities");
}

async function getActivity(activityId) {
  return apiRequest(`/activities/${activityId}`);
}

async function createActivity(clubId, activityData) {
  return apiRequest(`/clubs/${clubId}/activities`, {
    method: "POST",
    body: JSON.stringify(activityData),
  });
}

async function updateActivity(activityId, activityData) {
  return apiRequest(`/activities/${activityId}`, {
    method: "PUT",
    body: JSON.stringify(activityData),
  });
}

async function cancelActivity(activityId) {
  return apiRequest(`/activities/${activityId}/cancel`, {
    method: "PATCH",
  });
}

async function markInterest(activityId) {
  return apiRequest(`/activities/${activityId}/interest`, {
    method: "POST",
  });
}

async function getInterestedStudents(activityId) {
  return apiRequest(`/activities/${activityId}/interested`);
}

async function getCompanions(activityId) {
  return apiRequest(`/activities/${activityId}/companions`);
}

async function inviteCompanion(activityId, studentId, title = "") {
  const body = title.trim()
    ? { title: title.trim() }
    : {};

  return apiRequest(
    `/activities/${activityId}/companions/${studentId}/invite`,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );
}

export {
  getActivities,
  getActivity,
  createActivity,
  updateActivity,
  cancelActivity,
  markInterest,
  getInterestedStudents,
  getCompanions,
  inviteCompanion,
};