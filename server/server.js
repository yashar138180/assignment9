import express from "express";
import Book from "./models/Book.js";
import Author from "./models/Author.js";
import mongoose from "mongoose";
import cors from "cors";
import {
  createBook,
  deleteBook,
  findDuplicate,
  getAllBooks,
  getBookById,
  replaceBook,
} from "./booksStore.js";
import { isPlainObject, parseId, pickBookFields, validateBook, validateQuery } from "./validate.js";

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

function compareByField(a, b, field) {
  if (field === "title" || field === "author") {
    return a[field].localeCompare(b[field], undefined, { sensitivity: "base" });
  }
  return a[field] - b[field];
}

// Returns a NEW sorted array (toSorted), the stored array is never changed.
// Books without a rating always go last when sorting by rating.
function sortBooks(list, field = "id", order = "asc") {
  const direction = order === "desc" ? -1 : 1;
  return list.toSorted((a, b) => {
    if (field === "rating") {
      if (a.rating === null && b.rating === null) return 0;
      if (a.rating === null) return 1;
      if (b.rating === null) return -1;
    }
    return direction * compareByField(a, b, field);
  });
}
// Logs every request so it is visible in the terminal.
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});


// CORS: only the React client's exact origin may call this API (never "*").
app.use(cors({ origin: CLIENT_ORIGIN }));

// Parses JSON request bodies into req.body. Must come before the routes.
app.use(express.json());

// ---------- routes go here ----------

app.get("/api/books", async (req, res) => {
  const { options, error } = validateQuery(req.query);
  if (error) {
    return res.status(400).json({ error });
  }

  const books = await getAllBooks();
  const filtered = books.filter(
    (book) =>
      (options.genre === undefined || book.genre === options.genre) &&
      (options.read === undefined || book.read === options.read) &&
      (options.q === "" ||
        book.title.toLowerCase().includes(options.q) ||
        book.author.toLowerCase().includes(options.q)),
  );
  const sorted = sortBooks(filtered, options.sort, options.order);
  const start = (options.page - 1) * options.limit;

  res.json(sorted.slice(start, start + options.limit));
});

app.get("/api/books/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid book id" });
  }

  const book = await Book.findById(id).populate("author", "name");
  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  return res.json(book);
});

app.post("/api/books", async (req, res) => {
  const { title, author, year, genre, read, rating, tags } = req.body ?? {};
  const book = new Book({ title, author, year, genre, read, rating, tags });

  await book.validate();

  const authorExists = await Author.exists({ _id: book.author });
  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  await book.save();
  await book.populate("author", "name");

  return res.status(201).location(`/api/books/${book.id}`).json(book);
});

// PUT replaces the whole book: the body must be a complete, valid book.
app.put("/api/books/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "id must be a positive integer" });
  }
  if (!(await getBookById(id))) {
    return res.status(404).json({ error: `No book with id ${id}` });
  }

  const { book, error } = validateBook(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  if (await findDuplicate(book.title, book.author, id)) {
    return res
      .status(409)
      .json({ error: `A book titled "${book.title}" by ${book.author} already exists` });
  }

  res.json(await replaceBook(id, book));
});

// PATCH changes only the fields sent; the merged book must still be valid.
app.patch("/api/books/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "id must be a positive integer" });
  }
  const existing = await getBookById(id);
  if (!existing) {
    return res.status(404).json({ error: `No book with id ${id}` });
  }
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: "Request body must be a JSON object" });
  }

  const merged = { ...existing, ...pickBookFields(req.body) };
  const { book, error } = validateBook(merged);
  if (error) {
    return res.status(400).json({ error });
  }
  if (await findDuplicate(book.title, book.author, id)) {
    return res
      .status(409)
      .json({ error: `A book titled "${book.title}" by ${book.author} already exists` });
  }

  res.json(await replaceBook(id, book));
});

app.delete("/api/books/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "id must be a positive integer" });
  }
  if (!(await deleteBook(id))) {
    return res.status(404).json({ error: `No book with id ${id}` });
  }

  // 204 No Content: success with an empty body.
  res.status(204).end();
});

// Statistics are computed from the current data on every request, never stored.
app.get("/api/stats", async (req, res) => {
  const books = await getAllBooks();
  const readCount = books.filter((book) => book.read).length;
  const rated = books.filter((book) => book.rating !== null);
  const averageRating =
    rated.length === 0
      ? null
      : Math.round((rated.reduce((sum, book) => sum + book.rating, 0) / rated.length) * 10) / 10;
  const byGenre = books.reduce(
    (counts, book) => ({ ...counts, [book.genre]: (counts[book.genre] ?? 0) + 1 }),
    {},
  );

  res.json({
    total: books.length,
    read: readCount,
    unread: books.length - readCount,
    averageRating,
    byGenre,
  });
});

// Deliberately throws inside an async handler to prove the error middleware works.
// Kept on purpose and documented in the README.
app.get("/api/crash", async () => {
  throw new Error("Deliberate crash to test the error handler");
});
app.get("/api/authors", async (req, res) => {
  const authors = await Author.find().sort({ name: 1 });
  return res.json(authors);
});

app.post("/api/authors", async (req, res) => {
  const { name, born } = req.body ?? {};
  const author = await Author.create({ name, born });

  return res
    .location(`/api/authors/${author.id}`)
    .status(201)
    .json(author);
});
async function loadAuthor(req, res, next) {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid author id" });
  }

  const author = await Author.findById(id);
  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  res.locals.author = author;
  return next();
}

app.get("/api/authors/:id", loadAuthor, (req, res) => {
  return res.json(res.locals.author);
});

app.patch("/api/authors/:id", loadAuthor, async (req, res) => {
  const author = res.locals.author;
  const body = req.body ?? {};

  for (const field of ["name", "born"]) {
    if (Object.hasOwn(body, field)) {
      author.set(field, body[field]);
    }
  }

  await author.save();
  return res.json(author);
});

app.delete("/api/authors/:id", loadAuthor, async (req, res) => {
  const author = res.locals.author;
  const hasBooks = await Book.exists({ author: author._id });

  if (hasBooks) {
    return res.status(409).json({ error: "This author still has books" });
  }

  await author.deleteOne();
  return res.status(204).end();
});

// 404 fallback for any request that matched no route.
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});
function translateDatabaseError(error) {
  if (error.name === "ValidationError") {
    return {
      status: 400,
      body: {
        error: "Validation failed",
        details: Object.values(error.errors).map((field) => field.message),
      },
    };
  }

  if (error.name === "CastError") {
    return { status: 400, body: { error: "Invalid value" } };
  }

  if (error.code === 11000) {
    return { status: 409, body: { error: "A record with these values already exists" } };
  }

  return null;
}

// Error-handling middleware (four parameters), registered after all routes.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  const databaseError = translateDatabaseError(err);
if (databaseError) {
  return res.status(databaseError.status).json(databaseError.body);
}
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Author.init();
  await Book.init();
  console.log("Connected to MongoDB");
} catch (error) {
  console.error(`Could not connect to MongoDB: ${error.message}`);
  process.exit(1);
}

app.listen(PORT, (error) => {
  // Express 5 passes startup errors (for example a port already in use) here.
  if (error) {
    console.error(`Could not start the server on port ${PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Server is running at http://localhost:${PORT}`);
  console.log(`Accepting requests from ${CLIENT_ORIGIN}`);
});