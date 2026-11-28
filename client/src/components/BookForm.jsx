import { useState } from "react";
import { GENRES } from "../api/books";
import RequestError from "./RequestError.jsx";

const EMPTY_VALUES = {
  title: "",
  author: "",
  year: "",
  genre: "fiction",
  read: false,
  rating: "",
  tags: "",
};

function toFormValues(book) {
  if (!book) {
    return EMPTY_VALUES;
  }

  return {
    title: book.title,
    author: book.author?.id ?? "",
    year: String(book.year),
    genre: book.genre,
    read: book.read,
    rating: book.rating === null ? "" : String(book.rating),
    tags: (book.tags ?? []).join(", "),
  };
}

function BookForm({ book, authors, onSave, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(book));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function change(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const bookData = {
      title: values.title,
      author: values.author,
      year: Number(values.year),
      genre: values.genre,
      read: values.read,
      rating: values.read && values.rating !== "" ? Number(values.rating) : null,
      tags: values.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    try {
      await onSave(bookData);
      if (!book) {
        setValues(EMPTY_VALUES);
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="book-form" onSubmit={handleSubmit}>
      <h2>{book ? `Edit "${book.title}"` : "Add a book"}</h2>

      <label>
        Title
        <input
          value={values.title}
          onChange={(e) => change("title", e.target.value)}
          required
        />
      </label>

      <label>
        Author
        <select
          value={values.author}
          onChange={(e) => change("author", e.target.value)}
          required
        >
          <option value="" disabled>
            Choose an author
          </option>
          {authors.map((author) => (
            <option key={author.id} value={author.id}>
              {author.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Year
        <input
          type="number"
          value={values.year}
          onChange={(e) => change("year", e.target.value)}
          required
        />
      </label>

      <label>
        Genre
        <select value={values.genre} onChange={(e) => change("genre", e.target.value)}>
          {GENRES.map((genre) => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>
      </label>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={values.read}
          onChange={(e) => change("read", e.target.checked)}
        />
        I have read it
      </label>

      <label>
        Rating
        <select
          value={values.rating}
          onChange={(e) => change("rating", e.target.value)}
          disabled={!values.read}
        >
          <option value="">No rating</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <label>
        Tags (comma-separated)
        <input
          value={values.tags}
          onChange={(e) => change("tags", e.target.value)}
          placeholder="magic, classic"
        />
      </label>

      <div className="form-actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : book ? "Save changes" : "Add book"}
        </button>
        {book && (
          <button type="button" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
      </div>

      <RequestError error={error} />
    </form>
  );
}

export default BookForm;