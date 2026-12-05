const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

let token = null;
let unauthorizedHandler = null;

export function setToken(nextToken) {
  token = nextToken;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function request(
  path,
  { method = "GET", body, signal, includeHeaders = false } = {},
) {
  const sentToken = token;
  const headers = {};
  const options = { method, signal, headers };

  if (sentToken) {
    headers.Authorization = `Bearer ${sentToken}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${path}`, options);

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && sentToken && sentToken === token) {
      unauthorizedHandler?.();
    }

    const error = new Error(
      data?.error ?? `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    error.details = Array.isArray(data?.details) ? data.details : [];
    throw error;
  }

  return includeHeaders ? { data, headers: response.headers } : data;
}