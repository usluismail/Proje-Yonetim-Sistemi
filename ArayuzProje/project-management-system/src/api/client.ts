import axios from "axios";
import { getToken } from "../auth/session";

export const api = axios.create({ baseURL: "" }); // Vite proxy

api.interceptors.request.use(cfg => {
  const token = getToken();
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) {
    console.warn("401: Yetkisiz (token yok/geçersiz).");
  }
  return Promise.reject(err);
});
