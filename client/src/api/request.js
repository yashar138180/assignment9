const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export async function request(
  path,
  { method = "GET", body, signal, includeHeaders = false } = {},
) {
  const options = { method, signal };

  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${path}`, options);
  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(
      data?.error ?? `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    error.details = Array.isArray(data?.details) ? data.details : [];
    throw error;
  }

  return includeHeaders ? { data, headers: response.headers } : data;
}