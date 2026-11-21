// All fetch calls live here. Components never build URLs or call fetch.

// Same genres the server accepts (used by the filter and the form).
export const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];
// Shared helper: JSON body + Content-Type only when there is a body,
// response.ok check, server { error } -> Error, and the 204 case.
async function request(path, { method = "GET", body, signal } = {}) {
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
    throw new Error(data?.error ?? `Request failed with status ${response.status}`);
  }
  return data;
}

// Builds the query string safely: URLSearchParams encodes every value.
export function getBooks(filters, signal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value !== undefined && value !== null) {
      params.set(key, value);
    }
  }
  const query = params.toString();
  return request(`/api/books${query ? `?${query}` : ""}`, { signal });
}

export function getStats(signal) {
  return request("/api/stats", { signal });
}

export function createBook(book) {
  return request("/api/books", { method: "POST", body: book });
}

export function replaceBook(id, book) {
  return request(`/api/books/${id}`, { method: "PUT", body: book });
}

export function updateBook(id, changes) {
  return request(`/api/books/${id}`, { method: "PATCH", body: changes });
}

export function deleteBook(id) {
  return request(`/api/books/${id}`, { method: "DELETE" });
}