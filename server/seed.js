import mongoose from "mongoose";
import bcrypt from "bcrypt";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";

const uri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const password = process.env.SEED_PASSWORD;

if (
  !password ||
  [...password].length < 8 ||
  Buffer.byteLength(password, "utf8") > 72
) {
  console.error("SEED_PASSWORD must be at least 8 characters and at most 72 bytes");
  process.exit(1);
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init(), User.init()]);

  const accounts = [
    { email: "reader-one@example.test", role: "user" },
    { email: "reader-two@example.test", role: "user" },
    { email: "seed-admin@example.test", role: "admin" },
  ];

  const users = await Promise.all(
    accounts.map(async (account) => ({
      ...account,
      passwordHash: await bcrypt.hash(password, 12),
    })),
  );

  await Book.deleteMany({});
  await Author.deleteMany({});
  await User.deleteMany({});

  const [firstUser, secondUser] = await User.insertMany(users);

  const [leGuin, tolkien, sagan, tuchman] = await Author.insertMany([
    { name: "Ursula Le Guin", born: 1929 },
    { name: "J. R. R. Tolkien", born: 1892 },
    { name: "Carl Sagan", born: 1934 },
    { name: "Barbara Tuchman", born: 1912 },
  ]);

  const books = await Book.insertMany([
    {
      title: "A Wizard of Earthsea",
      author: leGuin._id,
      owner: firstUser._id,
      year: 1968,
      genre: "fantasy",
      read: true,
      rating: 5,
      tags: ["magic", "classic"],
    },
    {
      title: "The Dispossessed",
      author: leGuin._id,
      owner: firstUser._id,
      year: 1974,
      genre: "fiction",
    },
    {
      title: "The Hobbit",
      author: tolkien._id,
      owner: firstUser._id,
      year: 1937,
      genre: "fantasy",
      read: true,
      rating: 4,
      tags: ["adventure"],
    },
    {
      title: "The Fellowship of the Ring",
      author: tolkien._id,
      owner: secondUser._id,
      year: 1954,
      genre: "fantasy",
    },
    {
      title: "Cosmos",
      author: sagan._id,
      owner: secondUser._id,
      year: 1980,
      genre: "science",
      tags: ["space"],
    },
    {
      title: "Pale Blue Dot",
      author: sagan._id,
      owner: secondUser._id,
      year: 1994,
      genre: "science",
    },
    {
      title: "The Guns of August",
      author: tuchman._id,
      owner: secondUser._id,
      year: 1962,
      genre: "history",
    },
    {
      title: "A Distant Mirror",
      author: tuchman._id,
      owner: secondUser._id,
      year: 1978,
      genre: "history",
    },
  ]);

  console.log(`Seeded ${users.length} users, 4 authors and ${books.length} books`);
} catch (error) {
  console.error(`Could not seed the database (${error.name})`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}