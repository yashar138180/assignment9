import { useEffect, useState } from "react";
import { getBooks } from "./api/books";
import BookFilters from "./components/BookFilters";
import BookList from "./components/BookList";

const INITIAL_FILTERS = { q: "", genre: "", read: "", sort: "", order: "asc" };

function App() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Every filter change asks the server for a new list.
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
  }, [filters]);

  function changeFilter(name, value) {
    // New object every time: state is never changed in place.
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  return (
    <div className="app">
      <header>
        <h1>Reading List</h1>
      </header>

      <main>
        <BookFilters filters={filters} onChange={changeFilter} />

        {loading && <p>Loading books...</p>}
        {error && <p className="error">Could not load books: {error}</p>}
        {!loading && !error && books.length === 0 && <p>No books match your filters.</p>}
        {!loading && !error && books.length > 0 && <BookList books={books} />}
      </main>
    </div>
  );
}

export default App;