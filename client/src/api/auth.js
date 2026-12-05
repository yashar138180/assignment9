import { request } from "./request.js";

export function register(email, password) {
  return request("/api/auth/register", {
    method: "POST",
    body: { email, password },
  });
}

export function login(email, password) {
  return request("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function getMe(signal) {
  return request("/api/me", { signal });
}