// src/services/authService.js
// Wraps all authentication-related REST API calls.

import api from "./api";

const register = async (name, email, password) => {
  const { data } = await api.post("/auth/register", { name, email, password });
  return data.data; // { user, token }
};

const login = async (email, password) => {
  const { data } = await api.post("/auth/login", { email, password });
  return data.data; // { user, token }
};

const getProfile = async () => {
  const { data } = await api.get("/auth/profile");
  return data.data.user;
};

const logout = async () => {
  try {
    await api.post("/auth/logout");
  } finally {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }
};

export default { register, login, getProfile, logout };
