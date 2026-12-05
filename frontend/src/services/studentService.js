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

async function getStudents(filters = {}) {
  return apiRequest(`/students${buildQuery(filters)}`);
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
};