export const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];
export const BOOK_FIELDS = ["title", "author", "year", "genre", "read", "rating"];
const SORT_FIELDS = ["title", "author", "year", "rating"];

// "12" -> 12; "0", "-3", "abc", "1.5", "12abc" -> null
export function parseId(value) {
  return /^[1-9]\d*$/.test(String(value)) ? Number(value) : null;
}

export function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Keeps only the known book fields (unknown fields and "id" are ignored).
export function pickBookFields(input) {
  return Object.fromEntries(Object.entries(input).filter(([key]) => BOOK_FIELDS.includes(key)));
}

function checkText(value, name) {
  if (value === undefined) {
    return `${name} is required`;
  }
  if (typeof value !== "string") {
    return `${name} must be a string`;
  }
  const length = value.trim().length;
  if (length < 1 || length > 100) {
    return `${name} must be 1 to 100 characters long (after trimming)`;
  }
  return null;
}

// Returns { book } with clean values, or { error } with a message.
export function validateBook(input) {
  if (!isPlainObject(input)) {
    return { error: "Request body must be a JSON object" };
  }

  const { title, author, year, genre, read = false, rating = null } = input;
  const currentYear = new Date().getFullYear();

  const textError = checkText(title, "title") ?? checkText(author, "author");
  if (textError) {
    return { error: textError };
  }
  if (!Number.isInteger(year) || year < 1000 || year > currentYear) {
    return { error: `year must be an integer between 1000 and ${currentYear}` };
  }
  if (!GENRES.includes(genre)) {
    return { error: `genre must be one of: ${GENRES.join(", ")}` };
  }
  if (typeof read !== "boolean") {
    return { error: "read must be true or false" };
  }
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) {
    return { error: "rating must be an integer from 1 to 5, or null" };
  }
  if (rating !== null && !read) {
    return { error: "rating is allowed only when read is true" };
  }

  return {
    book: { title: title.trim(), author: author.trim(), year, genre, read, rating },
  };
}

// Returns { options } with parsed values, or { error } with a message.
export function validateQuery(query) {
  for (const [key, value] of Object.entries(query)) {
    if (typeof value !== "string") {
      return { error: `Query parameter "${key}" must be given only once` };
    }
  }

  const { genre, read, q = "", sort, order = "asc", limit = "50", page = "1" } = query;

  if (genre !== undefined && !GENRES.includes(genre)) {
    return { error: `genre must be one of: ${GENRES.join(", ")}` };
  }
  if (read !== undefined && read !== "true" && read !== "false") {
    return { error: "read must be true or false" };
  }
  if (sort !== undefined && !SORT_FIELDS.includes(sort)) {
    return { error: `sort must be one of: ${SORT_FIELDS.join(", ")}` };
  }
  if (order !== "asc" && order !== "desc") {
    return { error: "order must be asc or desc" };
  }
  const limitNumber = parseId(limit);
  if (limitNumber === null || limitNumber > 50) {
    return { error: "limit must be an integer from 1 to 50" };
  }
  const pageNumber = parseId(page);
  if (pageNumber === null) {
    return { error: "page must be a positive integer" };
  }

  return {
    options: {
      genre,
      read: read === undefined ? undefined : read === "true",
      q: q.trim().toLowerCase(),
      sort,
      order,
      limit: limitNumber,
      page: pageNumber,
    },
  };
}