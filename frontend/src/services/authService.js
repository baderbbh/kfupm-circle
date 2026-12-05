import { apiRequest, setToken, clearToken } from "./api";

async function signup(userData) {
  return apiRequest("/auth/signup", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

async function verifyEmail(email, code) {
  const response = await apiRequest("/auth/verify", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });

  if (response?.data?.token) {
    setToken(response.data.token);
  }

  return response;
}

async function resendCode(email) {
  return apiRequest("/auth/resend-code", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

async function login(email, password) {
  const response = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  if (response?.data?.token) {
    setToken(response.data.token);
  }

  return response;
}

async function logout() {
  try {
    return await apiRequest("/auth/logout", {
      method: "POST",
    });
  } finally {
    clearToken();
  }
}

async function getCurrentUser() {
  return apiRequest("/auth/me");
}

async function forgotPassword(email) {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

async function resetPassword(email, token, password) {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({
      email,
      token,
      password,
    }),
  });
}

export {
  signup,
  verifyEmail,
  resendCode,
  login,
  logout,
  getCurrentUser,
  forgotPassword,
  resetPassword,
};