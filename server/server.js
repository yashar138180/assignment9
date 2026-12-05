import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import cors from "cors";
import { requireAuth, requireRole } from "./middleware/auth.js";
import User from "./models/User.js";
import Book from "./models/Book.js";
import Author from "./models/Author.js";

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters");
  process.exit(1);
}

const dummyPasswordHash = await bcrypt.hash("dummy-password-for-comparison", 12);

function requestLogger(req, res, next) {
  const startedAt = Date.now();

  res.once("finish", () => {
    const durationMs = Date.now() - startedAt;
    const path = req.originalUrl.split("?")[0];
    console.log(`${req.method} ${path} ${res.statusCode} ${durationMs}ms`);
  });

  next();
}

function validateId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    const resource = req.path.toLowerCase().startsWith("/api/books/")
      ? "book"
      : "author";
    return res.status(400).json({ error: `Invalid ${resource} id` });
  }

  return next();
}

app.use(requestLogger);
app.use(cors({
  origin: CLIENT_ORIGIN,
  exposedHeaders: ["X-Total-Count"],
}));
app.use(express.json());

app.post("/api/auth/register", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email and password must be strings" });
  }

  if ([...password].length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({
      error: "Password must be at least 8 characters and at most 72 bytes",
    });
  }

  const user = new User({ email });
  await user.validate(["email"]);
  user.passwordHash = await bcrypt.hash(password, 12);
  await user.save();

  return res.status(201).json(user);
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email and password must be strings" });
  }

  const user = await User.findOne({
    email: email.trim().toLowerCase(),
  }).select("+passwordHash");

  const passwordMatches = await bcrypt.compare(
    password,
    user?.passwordHash ?? dummyPasswordHash,
  );

  if (!user || !passwordMatches || Buffer.byteLength(password, "utf8") > 72) {
    return res
      .set("WWW-Authenticate", "Bearer")
      .status(401)
      .json({ error: "Invalid email or password" });
  }

  const token = jwt.sign({ role: user.role }, JWT_SECRET, {
    algorithm: "HS256",
    subject: user.id,
    expiresIn: JWT_EXPIRES_IN,
    noTimestamp: true,
  });

  return res.status(200).json({ token, user });
});

app.use("/api/authors", requireAuth);
app.use("/api/me", requireAuth);
app.use("/api/books", requireAuth);
app.use("/api/stats", requireAuth);

app.get("/api/me", (req, res) => {
  return res.json(req.user);
});

app.get("/api/books", async (req, res) => {
  const query = req.query;
  const allowed = ["genre", "read", "author", "tag", "q", "sort", "order", "limit", "page"];

  for (const [key, value] of Object.entries(query)) {
    if (!allowed.includes(key) || typeof value !== "string" || !value.trim()) {
      return res.status(400).json({ error: `Invalid query parameter: ${key}` });
    }
  }

  const { genre, read, author, tag, q } = query;
  const sort = query.sort ?? "createdAt";
  const order = query.order ?? "asc";
  const limitText = query.limit ?? "10";
  const pageText = query.page ?? "1";
  const limit = Number(limitText);
  const page = Number(pageText);
  const skip = (page - 1) * limit;

  if (!["title", "year", "rating", "createdAt"].includes(sort)) {
    return res.status(400).json({ error: "Invalid sort field" });
  }
  if (!["asc", "desc"].includes(order)) {
    return res.status(400).json({ error: "Invalid sort order" });
  }
  if (!/^\d+$/.test(limitText) || limit < 1 || limit > 50) {
    return res.status(400).json({ error: "Limit must be an integer from 1 to 50" });
  }
  if (!/^\d+$/.test(pageText) || page < 1 ||
      !Number.isSafeInteger(page) || !Number.isSafeInteger(skip)) {
    return res.status(400).json({ error: "Invalid page number" });
  }

  const filter = { owner: req.user._id };

  if (genre !== undefined) {
    if (!Book.schema.path("genre").enumValues.includes(genre)) {
      return res.status(400).json({ error: "Invalid genre" });
    }
    filter.genre = genre;
  }

  if (read !== undefined) {
    if (read !== "true" && read !== "false") {
      return res.status(400).json({ error: "Read must be true or false" });
    }
    filter.read = read === "true";
  }

  if (author !== undefined) {
    if (!mongoose.isObjectIdOrHexString(author)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    filter.author = author;
  }

  if (tag !== undefined) {
    const normalizedTag = tag.trim().toLowerCase();
    if (normalizedTag.length > 20) {
      return res.status(400).json({ error: "Tag must be at most 20 characters" });
    }
    filter.tags = normalizedTag;
  }

  if (q !== undefined) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = new RegExp(escaped, "i");
  }

  const direction = order === "asc" ? 1 : -1;
  const [books, total] = await Promise.all([
    Book.find(filter)
      .sort({ [sort]: direction, _id: 1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "name"),
    Book.countDocuments(filter),
  ]);

  return res.set("X-Total-Count", String(total)).json(books);
});

app.get("/api/books/:id", validateId, async (req, res) => {
  const book = await Book.findOne({
    _id: req.params.id,
    owner: req.user._id,
  }).populate("author", "name");

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  return res.json(book);
});

app.post("/api/books", async (req, res) => {
  const { title, author, year, genre, read, rating, tags } = req.body ?? {};
  const book = new Book({
    title,
    author,
    year,
    genre,
    read,
    rating,
    tags,
    owner: req.user._id,
  });

  await book.validate();

  const authorExists = await Author.exists({ _id: book.author });
  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  await book.save();
  await book.populate("author", "name");

  return res.status(201).location(`/api/books/${book.id}`).json(book);
});

const bookFields = ["title", "author", "year", "genre", "read", "rating", "tags"];

async function updateBook(req, res, replace) {
  const filter = { _id: req.params.id, owner: req.user._id };
  const book = await Book.findOne(filter);

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  const body = req.body ?? {};
  const defaults = replace ? new Book() : null;

  for (const field of bookFields) {
    if (Object.hasOwn(body, field)) {
      book.set(field, body[field]);
    } else if (replace) {
      book.set(field, defaults.get(field));
    }
  }

  await book.validate();

  const authorExists = await Author.exists({ _id: book.author });
  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  // Mongoose adds this condition to the update performed by save().
  book.$where = { owner: req.user._id };

  try {
    await book.save();
  } catch (error) {
    if (error instanceof mongoose.Error.DocumentNotFoundError) {
      return res.status(404).json({ error: "Book not found" });
    }
    throw error;
  }

  await book.populate("author", "name");
  return res.json(book);
}

app.put("/api/books/:id", validateId, (req, res) => {
  return updateBook(req, res, true);
});

app.patch("/api/books/:id", validateId, (req, res) => {
  return updateBook(req, res, false);
});

app.delete("/api/books/:id", validateId, async (req, res) => {
  const book = await Book.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  return res.status(204).end();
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
  const author = await Author.findById(req.params.id);

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  res.locals.author = author;
  return next();
}

app.get("/api/authors/:id", validateId, loadAuthor, (req, res) => {
  return res.json(res.locals.author);
});

app.patch("/api/authors/:id", requireRole("admin"), validateId, loadAuthor, async (req, res) => {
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

app.delete("/api/authors/:id", requireRole("admin"), validateId, loadAuthor, async (req, res) => {
  const author = res.locals.author;
  const hasBooks = await Book.exists({ author: author._id });

  if (hasBooks) {
    return res.status(409).json({ error: "This author still has books" });
  }

  await author.deleteOne();
  return res.status(204).end();
});

app.get("/api/stats", async (req, res) => {
  const books = await Book.find({ owner: req.user._id }).select("read rating genre");
  const byGenre = {};
  let read = 0;
  let ratingSum = 0;
  let ratedCount = 0;

  for (const book of books) {
    if (book.read) read += 1;

    if (Number.isInteger(book.rating)) {
      ratingSum += book.rating;
      ratedCount += 1;
    }

    byGenre[book.genre] = (byGenre[book.genre] ?? 0) + 1;
  }

  const averageRating =
    ratedCount === 0 ? null : Number((ratingSum / ratedCount).toFixed(1));

  return res.json({
    total: books.length,
    read,
    unread: books.length - read,
    averageRating,
    byGenre,
  });
});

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
    return {
      status: 409,
      body: { error: "A record with these values already exists" },
    };
  }

  return null;
}

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }

  const databaseError = translateDatabaseError(err);
  if (databaseError) {
    return res.status(databaseError.status).json(databaseError.body);
  }

  console.error(err.name);
  return res.status(500).json({ error: "Something went wrong" });
});

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Author.init();
  await Book.init();
  await User.init();
  console.log("Connected to MongoDB");
} catch (error) {
  console.error(`Could not initialize MongoDB (${error.name})`);
  process.exit(1);
}

app.listen(PORT, (error) => {
  if (error) {
    console.error(`Could not start the server on port ${PORT}: ${error.message}`);
    process.exit(1);
  }

  console.log(`Server is running at http://localhost:${PORT}`);
  console.log(`Accepting requests from ${CLIENT_ORIGIN}`);
});