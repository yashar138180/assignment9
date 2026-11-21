function StatsPanel({ stats, error }) {
  if (error) {
    return (
      <section className="stats">
        <p className="error">Could not load statistics: {error}</p>
      </section>
    );
  }
  if (!stats) {
    return (
      <section className="stats">
        <p>Loading statistics...</p>
      </section>
    );
  }

  return (
    <section className="stats">
      <h2>Statistics</h2>
      <ul className="stats-numbers">
        <li>
          <strong>{stats.total}</strong> books
        </li>
        <li>
          <strong>{stats.read}</strong> read
        </li>
        <li>
          <strong>{stats.unread}</strong> unread
        </li>
        <li>
          <strong>{stats.averageRating ?? "-"}</strong> average rating
        </li>
      </ul>
      <p className="by-genre">
        {Object.entries(stats.byGenre)
          .map(([genre, count]) => `${genre}: ${count}`)
          .join(" · ")}
      </p>
    </section>
  );
}

export default StatsPanel;