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

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function normalizeStudent(student) {
  const profile = student?.profile || {};

  return {
    id: student?.id || "",
    name: student?.name || "",
    initials: getInitials(student?.name || ""),
    role: student?.role || "student",
    major: profile.major || "",
    bio: profile.bio || "",
    courses: profile.courses || [],
    interests: profile.interests || [],
    hobbies: profile.hobbies || [],
    preferredActivities:
      profile.preferredActivities || [],
    score: student?.score || 0,
  };
}

async function getStudents(filters = {}) {
  return apiRequest(
    `/students${buildQuery(filters)}`
  );
}

async function getRecommendations() {
  return apiRequest("/students/recommendations");
}

async function getStudent(studentId) {
  return apiRequest(`/students/${studentId}`);
}

export {
  getStudents,
  getRecommendations,
  getStudent,
  normalizeStudent,
};