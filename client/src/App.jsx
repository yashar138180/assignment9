import { useEffect, useState } from "react";

import { createAuthor, deleteAuthor, getAuthors, updateAuthor } from "./api/authors.js";
import { useAuth } from "./AuthContext.jsx";
import {
  createBook,
  deleteBook,
  getBooks,
  getStats,
  replaceBook,
  updateBook,
} from "./api/books";
import BookFilters from "./components/BookFilters";
import BookForm from "./components/BookForm";
import BookList from "./components/BookList";
import RequestError from "./components/RequestError.jsx";
import StatsPanel from "./components/StatsPanel";

const INITIAL_FILTERS = {
  q: "",
  genre: "",
  author: "",
  read: "",
  sort: "",
  order: "asc",
};

const PAGE_SIZE = 5;

function App() {
  const { user, logout } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [editingBook, setEditingBook] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [pendingId, setPendingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [authors, setAuthors] = useState([]);
  const [authorsError, setAuthorsError] = useState(null);
  const [authorName, setAuthorName] = useState("");
  const [authorBusy, setAuthorBusy] = useState(false);
  const [authorActionError, setAuthorActionError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    getAuthors(controller.signal)
      .then((data) => {
        setAuthors(data);
        setAuthorsError(null);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setAuthorsError(err.message);
        }
      });

    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getBooks(
      { ...filters, q: filters.q.trim(), page, limit: PAGE_SIZE },
      controller.signal,
    )
      .then(({ books, total }) => {
        if (controller.signal.aborted) {
          return;
        }

        const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }

        setBooks(books);
        setTotal(total);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError" || controller.signal.aborted) {
          return;
        }
        setError(err.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [filters, page, refreshKey]);

  useEffect(() => {
    const controller = new AbortController();

    getStats(controller.signal)
      .then((data) => {
        setStats(data);
        setStatsError(null);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setStatsError(err.message);
        }
      });

    return () => controller.abort();
  }, [refreshKey]);

  function refresh() {
    setRefreshKey((key) => key + 1);
  }

  function changeFilter(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  }

  async function handleSave(bookData) {
    if (editingBook) {
      await replaceBook(editingBook.id, bookData);
      setEditingBook(null);
    } else {
      await createBook(bookData);
    }
    refresh();
  }

  async function runBookAction(id, action) {
    setPendingId(id);
    setActionError(null);

    try {
      await action();
      refresh();
    } catch (err) {
      setActionError(err);
    } finally {
      setPendingId(null);
    }
  }

  function handleToggleRead(book) {
    const changes = book.read ? { read: false, rating: null } : { read: true };
    runBookAction(book.id, () => updateBook(book.id, changes));
  }

  function handleRate(book, rating) {
    runBookAction(book.id, () => updateBook(book.id, { rating }));
  }

  function handleDelete(book) {
    if (!window.confirm(`Delete "${book.title}"?`)) {
      return;
    }

    runBookAction(book.id, () => deleteBook(book.id));
  }

  async function handleAddAuthor(event) {
    event.preventDefault();
    setAuthorBusy(true);
    setAuthorActionError(null);

    try {
      await createAuthor({ name: authorName });
      setAuthorName("");
      refresh();
    } catch (err) {
      setAuthorActionError(err);
    } finally {
      setAuthorBusy(false);
    }
  }
async function handleEditAuthor(author) {
  const name = window.prompt("Author name", author.name)?.trim();
  if (!name || name === author.name) {
    return;
  }

  setAuthorBusy(true);
  setAuthorActionError(null);

  try {
    await updateAuthor(author.id, { name });
    refresh();
  } catch (err) {
    setAuthorActionError(err);
  } finally {
    setAuthorBusy(false);
  }
}
  async function handleDeleteAuthor(author) {
    if (!window.confirm(`Delete "${author.name}"?`)) {
      return;
    }

    setAuthorBusy(true);
    setAuthorActionError(null);

    try {
      await deleteAuthor(author.id);
      if (filters.author === author.id) {
        changeFilter("author", "");
      }
      refresh();
    } catch (err) {
      setAuthorActionError(err);
    } finally {
      setAuthorBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="app">
      <header>
        <p>Signed in as {user.email} ({user.role})</p>
<button type="button" onClick={() => logout()}>
  Log out
</button>
      </header>

      <main>
        <StatsPanel stats={stats} error={statsError} />

        <section>
          <h2>Authors</h2>

          {authorsError && (
            <p className="error">Could not load authors: {authorsError}</p>
          )}

          <form onSubmit={handleAddAuthor}>
            <label>
              Author name
              <input
                value={authorName}
                onChange={(event) => setAuthorName(event.target.value)}
                required
                maxLength={100}
              />
            </label>
            <button type="submit" disabled={authorBusy || !authorName.trim()}>
              Add author
            </button>
          </form>

          <RequestError error={authorActionError} />

          <ul>
            {authors.map((author) => (
              <li key={author.id}>
                {author.name}{" "}
                {user?.role === "admin" && (
  <>
    <button
      type="button"
      disabled={authorBusy}
      onClick={() => handleEditAuthor(author)}
    >
      Edit author
    </button>
    <button
      type="button"
      disabled={authorBusy}
      onClick={() => handleDeleteAuthor(author)}
    >
      Delete author
    </button>
  </>
)}
              </li>
            ))}
          </ul>
        </section>

        <BookForm
          key={editingBook ? editingBook.id : "new"}
          book={editingBook}
          authors={authors}
          onSave={handleSave}
          onCancel={() => setEditingBook(null)}
        />

        <BookFilters filters={filters} authors={authors} onChange={changeFilter} />

        <RequestError error={actionError} />
        {loading && <p>Loading books...</p>}
        {error && <p className="error">Could not load books: {error}</p>}

        {!loading && !error && books.length === 0 && (
          <p>No books match your filters.</p>
        )}

        {!loading && !error && books.length > 0 && (
          <BookList
            books={books}
            pendingId={pendingId}
            onEdit={setEditingBook}
            onToggleRead={handleToggleRead}
            onRate={handleRate}
            onDelete={handleDelete}
          />
        )}

        {!loading && !error && (
          <nav aria-label="Books pagination">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span> Page {page} of {pageCount} </span>
            <button
              type="button"
              disabled={page >= pageCount}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </main>
    </div>
  );
}

export default App;