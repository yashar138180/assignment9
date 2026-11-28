import { GENRES } from "../api/books";

function BookFilters({ filters, authors, onChange }) {
  return (
    <form className="filters" onSubmit={(e) => e.preventDefault()}>
      <input
        type="search"
        placeholder="Search title"
        aria-label="Search title"
        value={filters.q}
        onChange={(e) => onChange("q", e.target.value)}
      />

      <select
        aria-label="Genre"
        value={filters.genre}
        onChange={(e) => onChange("genre", e.target.value)}
      >
        <option value="">All genres</option>
        {GENRES.map((genre) => (
          <option key={genre} value={genre}>
            {genre}
          </option>
        ))}
      </select>

      <select
        aria-label="Author"
        value={filters.author}
        onChange={(e) => onChange("author", e.target.value)}
      >
        <option value="">All authors</option>
        {authors.map((author) => (
          <option key={author.id} value={author.id}>
            {author.name}
          </option>
        ))}
      </select>

      <select
        aria-label="Read status"
        value={filters.read}
        onChange={(e) => onChange("read", e.target.value)}
      >
        <option value="">Read and unread</option>
        <option value="true">Read</option>
        <option value="false">Unread</option>
      </select>

      <select
        aria-label="Sort by"
        value={filters.sort}
        onChange={(e) => onChange("sort", e.target.value)}
      >
        <option value="">Sort: default</option>
        <option value="title">Sort: title</option>
        <option value="createdAt">Sort: date added</option>
        <option value="year">Sort: year</option>
        <option value="rating">Sort: rating</option>
      </select>

      <select
        aria-label="Sort direction"
        value={filters.order}
        onChange={(e) => onChange("order", e.target.value)}
      >
        <option value="asc">Ascending</option>
        <option value="desc">Descending</option>
      </select>
    </form>
  );
}

export default BookFilters;