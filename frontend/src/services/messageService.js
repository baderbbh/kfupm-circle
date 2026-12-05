import { apiRequest } from "./api";

async function getConversation(studentId) {
  return apiRequest(`/messages/${studentId}`);
}

async function sendMessage(studentId, content) {
  return apiRequest(`/messages/${studentId}`, {
    method: "POST",
    body: JSON.stringify({
      content,
    }),
  });
}

export {
  getConversation,
  sendMessage,
};