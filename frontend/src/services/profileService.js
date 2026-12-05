import { apiRequest } from "./api";

async function getProfile() {
  return apiRequest("/profile");
}

async function createProfile(profileData) {
  return apiRequest("/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
}

async function updateProfile(profileData) {
  return apiRequest("/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
}

export {
  getProfile,
  createProfile,
  updateProfile,
};