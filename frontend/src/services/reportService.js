import { apiRequest } from "./api";

async function createReport(reportData) {
  return apiRequest("/reports", {
    method: "POST",
    body: JSON.stringify(reportData),
  });
}

async function getReports() {
  return apiRequest("/admin/reports");
}

async function resolveReport(reportId, decisionNote = "") {
  return apiRequest(`/admin/reports/${reportId}/resolve`, {
    method: "PATCH",
    body: JSON.stringify({
      decisionNote,
    }),
  });
}

async function dismissReport(reportId, decisionNote = "") {
  return apiRequest(`/admin/reports/${reportId}/dismiss`, {
    method: "PATCH",
    body: JSON.stringify({
      decisionNote,
    }),
  });
}

export {
  createReport,
  getReports,
  resolveReport,
  dismissReport,
};