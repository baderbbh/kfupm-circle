import { apiRequest } from "./api";

async function getProfile() {
  return apiRequest("/profile");
}

async function createProfile(profileData) {
  return apiRequest("/profile", {
    method: "POST",
    body: JSON.stringify(profileData),
  });
}

async function updateProfile(profileData) {
  return apiRequest("/profile", {
    method: "PATCH",
    body: JSON.stringify(profileData),
  });
}

export {
  getProfile,
  createProfile,
  updateProfile,
};