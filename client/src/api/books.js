import { request } from "./request.js";

export const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

export async function getBooks(filters, signal) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value !== undefined && value !== null) {
      params.set(key, value);
    }
  }

  const query = params.toString();
  const { data, headers } = await request(
    `/api/books${query ? `?${query}` : ""}`,
    { signal, includeHeaders: true },
  );

  return {
    books: data,
    total: Number(headers.get("X-Total-Count")),
  };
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