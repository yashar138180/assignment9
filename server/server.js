import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

// CORS: only the React client's exact origin may call this API (never "*").
app.use(cors({ origin: CLIENT_ORIGIN }));

// Parses JSON request bodies into req.body. Must come before the routes.
app.use(express.json());

// ---------- routes go here ----------

// 404 fallback for any request that matched no route.
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Error-handling middleware (four parameters), registered after all routes.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
  console.log(`Accepting requests from ${CLIENT_ORIGIN}`);
});