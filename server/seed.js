import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const uri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init()]);

  await Book.deleteMany({});
  await Author.deleteMany({});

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
      year: 1968,
      genre: "fantasy",
      read: true,
      rating: 5,
      tags: ["magic", "classic"],
    },
    { title: "The Dispossessed", author: leGuin._id, year: 1974, genre: "fiction" },
    {
      title: "The Hobbit",
      author: tolkien._id,
      year: 1937,
      genre: "fantasy",
      read: true,
      rating: 4,
      tags: ["adventure"],
    },
    { title: "The Fellowship of the Ring", author: tolkien._id, year: 1954, genre: "fantasy" },
    { title: "Cosmos", author: sagan._id, year: 1980, genre: "science", tags: ["space"] },
    { title: "Pale Blue Dot", author: sagan._id, year: 1994, genre: "science" },
    { title: "The Guns of August", author: tuchman._id, year: 1962, genre: "history" },
    { title: "A Distant Mirror", author: tuchman._id, year: 1978, genre: "history" },
  ]);

  console.log(`Seeded 4 authors and ${books.length} books`);
} catch (error) {
  console.error(`Could not seed the database: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}