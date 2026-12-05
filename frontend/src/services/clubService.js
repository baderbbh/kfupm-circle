import { apiRequest } from "./api";

async function getClubs(search = "") {
  const query = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : "";

  return apiRequest(`/clubs${query}`);
}

async function getClub(clubId) {
  return apiRequest(`/clubs/${clubId}`);
}

async function createClub(clubData) {
  return apiRequest("/clubs/proposals", {
    method: "POST",
    body: JSON.stringify(clubData),
  });
}

async function updateClub(clubId, clubData) {
  return apiRequest(`/clubs/${clubId}`, {
    method: "PUT",
    body: JSON.stringify(clubData),
  });
}

async function requestMembership(clubId) {
  return apiRequest(`/clubs/${clubId}/membership`, {
    method: "POST",
  });
}

async function getClubMembers(clubId) {
  return apiRequest(`/clubs/${clubId}/members`);
}

async function getMembershipRequests(clubId) {
  return apiRequest(
    `/clubs/${clubId}/membership-requests`
  );
}

async function approveMembership(clubId, requestId) {
  return apiRequest(
    `/clubs/${clubId}/membership-requests/${requestId}/approve`,
    {
      method: "PATCH",
    }
  );
}

async function rejectMembership(clubId, requestId) {
  return apiRequest(
    `/clubs/${clubId}/membership-requests/${requestId}/reject`,
    {
      method: "PATCH",
    }
  );
}

async function getAnnouncements(clubId) {
  return apiRequest(`/clubs/${clubId}/announcements`);
}

async function createAnnouncement(clubId, announcementData) {
  return apiRequest(`/clubs/${clubId}/announcements`, {
    method: "POST",
    body: JSON.stringify(announcementData),
  });
}

export {
  getClubs,
  getClub,
  createClub,
  updateClub,
  requestMembership,
  getClubMembers,
  getMembershipRequests,
  approveMembership,
  rejectMembership,
  getAnnouncements,
  createAnnouncement,
};