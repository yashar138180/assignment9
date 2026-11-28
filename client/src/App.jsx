import { useEffect, useState } from "react";
import { createBook, deleteBook, getBooks, getStats, replaceBook, updateBook } from "./api/books";
import BookFilters from "./components/BookFilters";
import BookForm from "./components/BookForm";
import BookList from "./components/BookList";
import StatsPanel from "./components/StatsPanel";
import { getAuthors } from "./api/authors.js";

const INITIAL_FILTERS = { q: "", genre: "", read: "", sort: "", order: "asc" };

function App() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [editingBook, setEditingBook] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [pendingId, setPendingId] = useState(null);
  // Increased after every successful change to reload the list and the stats.
  const [refreshKey, setRefreshKey] = useState(0);
  const [authors, setAuthors] = useState([]);
const [authorsError, setAuthorsError] = useState(null);

  // Every filter change asks the server for a new list.
  useEffect(() => {
  const controller = new AbortController();

  getAuthors(controller.signal)
    .then(setAuthors)
    .catch((error) => {
      if (error.name !== "AbortError") {
        setAuthorsError(error.message);
      }
    });

  return () => controller.abort();
}, []);
  // The cleanup aborts the previous request, so an old (slow) response
  // can never overwrite a newer one.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getBooks(filters, controller.signal)
      .then((data) => {
        setBooks(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") {
          return;
        }
        setError(err.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [filters, refreshKey]);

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
    // New object every time: state is never changed in place.
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  // Add (POST) or edit (PUT). The screen changes only after the server confirms.
  async function handleSave(bookData) {
    if (editingBook) {
      await replaceBook(editingBook.id, bookData);
      setEditingBook(null);
    } else {
      await createBook(bookData);
    }
    refresh();
  }

  // PATCH / DELETE for one book. The list and stats reload only after the server confirms.
  async function runBookAction(id, action) {
    setPendingId(id);
    setActionError(null);
    try {
      await action();
      refresh();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setPendingId(null);
    }
  }

  function handleToggleRead(book) {
    // Marking a book as unread also removes its rating (a rating needs read: true).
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

  return (
    <div className="app">
      <header>
        <h1>Reading List</h1>
      </header>

      <main>
        <StatsPanel stats={stats} error={statsError} />
        {authorsError && (
  <p className="error">Could not load authors: {authorsError}</p>
)}

        <BookForm
          key={editingBook ? editingBook.id : "new"}
          book={editingBook}
          authors={authors}
          onSave={handleSave}
          onCancel={() => setEditingBook(null)}
        />

        <BookFilters filters={filters} onChange={changeFilter} />

        {actionError && <p className="error">{actionError}</p>}
        {loading && <p>Loading books...</p>}
        {error && <p className="error">Could not load books: {error}</p>}
        {!loading && !error && books.length === 0 && <p>No books match your filters.</p>}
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
      </main>
    </div>
  );
}

export default App;