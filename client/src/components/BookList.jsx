function BookList({ books, pendingId, onEdit, onToggleRead, onRate, onDelete }) {
  return (
    <ul className="book-list">
      {books.map((book) => {
        const busy = pendingId === book.id;

        return (
          <li key={book.id} className="book">
            <div className="book-info">
              <strong>{book.title}</strong>
              <span>by {book.author?.name ?? "Unknown author"}</span>
              {book.tags?.length > 0 && (
                <span className="meta">Tags: {book.tags.join(", ")}</span>
              )}
              <span className="meta">
                {book.year} · {book.genre} · {book.read ? "Read" : "Unread"} ·{" "}
                {book.rating === null ? "No rating" : `${book.rating}/5`}
              </span>
            </div>

            <div className="book-actions">
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={book.read}
                  disabled={busy}
                  onChange={() => onToggleRead(book)}
                />
                Read
              </label>

              <select
                aria-label={`Rating for ${book.title}`}
                value={book.rating ?? ""}
                disabled={busy || !book.read}
                onChange={(e) =>
                  onRate(book, e.target.value === "" ? null : Number(e.target.value))
                }
              >
                <option value="">No rating</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>

              <button type="button" disabled={busy} onClick={() => onEdit(book)}>
                Edit
              </button>
              <button
                type="button"
                className="danger"
                disabled={busy}
                onClick={() => onDelete(book)}
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default BookList;