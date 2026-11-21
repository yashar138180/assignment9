// In-memory data store. Every function is async (like a real database)
// and never changes an existing array or object: it always builds new ones.

const SEED_BOOKS = [
  { id: 1, title: "The Hobbit", author: "J.R.R. Tolkien", year: 1937, genre: "fantasy", read: true, rating: 5 },
  { id: 2, title: "A Brief History of Time", author: "Stephen Hawking", year: 1988, genre: "science", read: true, rating: 4 },
  { id: 3, title: "Sapiens", author: "Yuval Noah Harari", year: 2011, genre: "history", read: false, rating: null },
  { id: 4, title: "1984", author: "George Orwell", year: 1949, genre: "fiction", read: true, rating: 5 },
  { id: 5, title: "The Name of the Wind", author: "Patrick Rothfuss", year: 2007, genre: "fantasy", read: false, rating: null },
  { id: 6, title: "Educated", author: "Tara Westover", year: 2018, genre: "non-fiction", read: true, rating: 3 },
];

// Object.freeze makes accidental in-place changes impossible.
let books = Object.freeze(SEED_BOOKS.map((book) => Object.freeze({ ...book })));
let nextId = books.length + 1;

// Simulates a slow data source.
function wait(ms = 50) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getAllBooks() {
  await wait();
  return books;
}

export async function getBookById(id) {
  await wait();
  return books.find((book) => book.id === id) ?? null;
}

// Same title and author (case-insensitive). ignoreId skips the book being edited.
export async function findDuplicate(title, author, ignoreId = null) {
  await wait();
  const t = title.toLowerCase();
  const a = author.toLowerCase();
  return (
    books.find(
      (book) => book.id !== ignoreId && book.title.toLowerCase() === t && book.author.toLowerCase() === a,
    ) ?? null
  );
}

export async function createBook(data) {
  await wait();
  const book = Object.freeze({ id: nextId, ...data });
  nextId += 1;
  books = Object.freeze([...books, book]);
  return book;
}

export async function replaceBook(id, data) {
  await wait();
  const book = Object.freeze({ id, ...data });
  books = Object.freeze(books.map((existing) => (existing.id === id ? book : existing)));
  return book;
}

export async function deleteBook(id) {
  await wait();
  const exists = books.some((book) => book.id === id);
  if (exists) {
    books = Object.freeze(books.filter((book) => book.id !== id));
  }
  return exists;
}