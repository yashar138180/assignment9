function BookList({ books }) {
  return (
    <ul className="book-list">
      {books.map((book) => (
        <li key={book.id} className="book">
          <div className="book-info">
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