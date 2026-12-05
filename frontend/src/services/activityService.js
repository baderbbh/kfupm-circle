import { apiRequest } from "./api";

async function getActivities() {
  return apiRequest("/activities");
}

async function getActivity(activityId) {
  return apiRequest(`/activities/${activityId}`);
}

async function createActivity(activityData) {
  return apiRequest("/activities", {
    method: "POST",
    body: JSON.stringify(activityData),
  });
}

async function updateActivity(activityId, activityData) {
  return apiRequest(`/activities/${activityId}`, {
    method: "PATCH",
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

export {
  getActivities,
  getActivity,
  createActivity,
  updateActivity,
  cancelActivity,
  markInterest,
  getInterestedStudents,
  getCompanions,
};