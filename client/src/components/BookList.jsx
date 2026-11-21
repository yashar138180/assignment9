function BookList({ books, onEdit }) {
  return (
    <ul className="book-list">
      {books.map((book) => (
        <li key={book.id} className="book">
          <div className="book-info">
                      <div className="book-actions">
            <button type="button" onClick={() => onEdit(book)}>
              Edit
            </button>
          </div>
            <strong>{book.title}</strong>
            <span>by {book.author}</span>
            <span className="meta">
              {book.year} · {book.genre} · {book.read ? "Read" : "Unread"} ·{" "}
              {book.rating === null ? "No rating" : `${book.rating}/5`}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default BookList;