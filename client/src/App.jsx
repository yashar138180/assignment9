import { useEffect, useState } from "react";
import { getBooks, getStats } from "./api/books";
import BookFilters from "./components/BookFilters";
import StatsPanel from "./components/StatsPanel";
import BookList from "./components/BookList";

const INITIAL_FILTERS = { q: "", genre: "", read: "", sort: "", order: "asc" };

function App() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
   const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);
  // Increased after every successful change to reload the list and the stats.
  const [refreshKey, setRefreshKey] = useState(0);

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

  return (
    <div className="app">
      <header>
        <h1>Reading List</h1>
      </header>

      <main>
                <StatsPanel stats={stats} error={statsError} />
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