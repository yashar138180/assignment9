# Assignment 9 - Reading List

A full-stack Reading List application: a REST API written with Node.js and Express 5 that keeps
books in memory, and a React client (built with Vite) that searches, filters, sorts, adds, edits,
rates and deletes books and shows statistics.

## How to install and run

You need Node.js (current LTS). Start the server and the client in **two terminals**.

### Server (port 3000)

```bash
cd server
npm install
npm run dev      # restarts on file changes (node --watch)
# or: npm start
```

| Variable        | Default                 | Meaning                                    |
| --------------- | ----------------------- | ------------------------------------------ |
| `PORT`          | `3000`                  | Port the API listens on                    |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The only origin allowed by CORS            |

Example in PowerShell: `$env:CLIENT_ORIGIN="http://localhost:5173"; npm run dev`

### Client (port 5173)

```bash
cd client
npm install
copy .env.example .env     # then edit VITE_API_URL if the API is not on port 3000
npm run dev
```

| Variable       | Example                 | Meaning                  |
| -------------- | ----------------------- | ------------------------ |
| `VITE_API_URL` | `http://localhost:3000` | Base URL of the API      |

Open http://localhost:5173. No Vite proxy is used: the browser calls the API directly and the
server answers with CORS headers.

## File Organization

```
assignment9/
├── server/
│   ├── server.js        Express app: CORS, JSON parsing, routes, 404 fallback, error middleware
│   ├── booksStore.js    in-memory books, async functions, never changes arrays/objects in place
│   ├── validate.js      hand-written validation for ids, books and query options
│   ├── package.json     "type": "module", start/dev scripts, express and cors
│   └── package-lock.json
├── client/
│   ├── src/
│   │   ├── api/books.js       every fetch call (shared request helper, VITE_API_URL)
│   │   ├── components/        BookFilters, BookForm, BookList, StatsPanel
│   │   ├── App.jsx            state, effects with AbortController, handlers
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example     documents VITE_API_URL (.env itself is not committed)
│   ├── index.html
│   └── package.json
├── .gitignore           node_modules/, .env, dist/
└── README.md
```

## API

| Method and path         | Success                          | Errors        |
| ----------------------- | -------------------------------- | ------------- |
| `GET /api/books`        | 200 list (query options below)   | 400           |
| `GET /api/books/:id`    | 200 one book                     | 400, 404      |
| `POST /api/books`       | 201 book + `Location` header     | 400, 409      |
| `PUT /api/books/:id`    | 200 replaced book                | 400, 404, 409 |
| `PATCH /api/books/:id`  | 200 changed book                 | 400, 404, 409 |
| `DELETE /api/books/:id` | 204 no body                      | 400, 404      |
| `GET /api/stats`        | 200 statistics                   | -             |
| `GET /api/crash`        | always 500 (see below)           | -             |

Query options for `GET /api/books`: `genre`, `read` (`true`/`false`), `q` (title or author,
case-insensitive), `sort` (`title`, `author`, `year`, `rating`; default by id), `order`
(`asc`/`desc`), `limit` (1-50, default 50) and `page` (default 1). An invalid or repeated parameter
is a 400. Books without a rating always sort last when sorting by rating.

All errors have the shape `{ "error": "message" }`: unknown `/api` paths give 404 `Not found`,
malformed JSON gives 400, and unexpected errors give 500 `Something went wrong` (the details are
only logged on the server).

**`GET /api/crash`** is kept on purpose: it throws inside an `async` handler to prove that Express 5
sends the error to the error-handling middleware. It always answers
`500 {"error":"Something went wrong"}` and the stack trace is printed only in the server terminal.

## Testing Evidence (curl --include)

The server was restarted before these requests, so it started from the 6 seed books.

```text
$ curl --include http://localhost:3000/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-gQo+qrc0oBDLuvQ2j7dnm8XWiO4"
Date: Sat, 21 Nov 2026 18:56:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":6,"read":4,"unread":2,"averageRating":4.3,"byGenre":{"fantasy":2,"science":1,"history":1,"fiction":1,"non-fiction":1}}

$ curl --include "http://localhost:3000/api/books?genre=fantasy&sort=year&order=desc"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 235
ETag: W/"eb-ppgQX4eSHWrSTPUR709jLwGqLKg"
Date: Sat, 21 Nov 2026 18:56:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"id":5,"title":"The Name of the Wind","author":"Patrick Rothfuss","year":2007,"genre":"fantasy","read":false,"rating":null},{"id":1,"title":"The Hobbit","author":"J.R.R. Tolkien","year":1937,"genre":"fantasy","read":true,"rating":5}]

$ curl --include http://localhost:3000/api/books/1
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 108
ETag: W/"6c-wksYbf6e3ZJvQpjSjKuybvZ7BPQ"
Date: Sat, 21 Nov 2026 18:56:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"The Hobbit","author":"J.R.R. Tolkien","year":1937,"genre":"fantasy","read":true,"rating":5}

$ curl --include -X POST -H "Content-Type: application/json" -d '{"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fiction"}' http://localhost:3000/api/books
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Location: /api/books/7
Content-Type: application/json; charset=utf-8
Content-Length: 105
ETag: W/"69-tBoRwMOlhgKVHHUJF7u7rGrfAM0"
Date: Sat, 21 Nov 2026 18:56:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fiction","read":false,"rating":null}

$ curl --include -X POST -H "Content-Type: application/json" -d '{"title":"Untitled","author":"Nobody","year":3000,"genre":"poetry"}' http://localhost:3000/api/books
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 57
ETag: W/"39-2hxkQVGUygT77eAZY8u2BQSh9Ts"
Date: Sat, 21 Nov 2026 18:56:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"year must be an integer between 1000 and 2026"}

$ curl --include "http://localhost:3000/api/books?genre=fiction&genre=history"
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 61
ETag: W/"3d-mM/lbCwRVSd1m+BO8iyf9IKY7kg"
Date: Sat, 21 Nov 2026 18:56:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Query parameter \"genre\" must be given only once"}

$ curl --include http://localhost:3000/api/books/999
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 31
ETag: W/"1f-JtcFpnNSa6ewx3SRpZz8uv6nuiI"
Date: Sat, 21 Nov 2026 18:56:43 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"No book with id 999"}

$ curl --include -X POST -H "Content-Type: application/json" -d '{"title":"dune","author":"FRANK HERBERT","year":1965,"genre":"fiction"}' http://localhost:3000/api/books
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 66
ETag: W/"42-CtlzQchPM6HgIAjlvAg18KUhoBA"
Date: Sat, 21 Nov 2026 18:56:43 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book titled \"dune\" by FRANK HERBERT already exists"}

$ curl --include -X PUT -H "Content-Type: application/json" -d '{"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fiction","read":true,"rating":5}' http://localhost:3000/api/books/7
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 101
ETag: W/"65-s6VdAsNwTDnGOXepYHOGSlzhiOg"
Date: Sat, 21 Nov 2026 18:56:43 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fiction","read":true,"rating":5}

$ curl --include -X PUT -H "Content-Type: application/json" -d '{"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fiction"}' http://localhost:3000/api/books/7
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 105
ETag: W/"69-tBoRwMOlhgKVHHUJF7u7rGrfAM0"
Date: Sat, 21 Nov 2026 18:56:43 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fiction","read":false,"rating":null}

$ curl --include -X PATCH -H "Content-Type: application/json" -d '{"read":true,"rating":4}' http://localhost:3000/api/books/7
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 101
ETag: W/"65-Ub3Y7/LBewvANFUnGwgK114SnAI"
Date: Sat, 21 Nov 2026 18:56:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"Dune","author":"Frank Herbert","year":1965,"genre":"fiction","read":true,"rating":4}

$ curl --include -X PATCH -H "Content-Type: application/json" -d '{"year":1966}' http://localhost:3000/api/books/7
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 101
ETag: W/"65-5lTsLakg9/tli0+BCdDwqupiWwI"
Date: Sat, 21 Nov 2026 18:56:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":7,"title":"Dune","author":"Frank Herbert","year":1966,"genre":"fiction","read":true,"rating":4}

$ curl --include http://localhost:3000/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-lbpyhjKUVeSYWlgYCMjbrVWAL9M"
Date: Sat, 21 Nov 2026 18:56:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":7,"read":5,"unread":2,"averageRating":4.2,"byGenre":{"fantasy":2,"science":1,"history":1,"fiction":2,"non-fiction":1}}

$ curl --include -X DELETE http://localhost:3000/api/books/7
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Date: Sat, 21 Nov 2026 18:56:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5



$ curl --include -X DELETE http://localhost:3000/api/books/7
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 29
ETag: W/"1d-ueMPigXDwoDFvB9SkJfgIZedCsw"
Date: Sat, 21 Nov 2026 18:56:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"No book with id 7"}

$ curl --include -X OPTIONS -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: PATCH" -H "Access-Control-Request-Headers: content-type" http://localhost:3000/api/books/1
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:9999
Vary: Origin, Access-Control-Request-Headers
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: content-type
Content-Length: 0
Date: Sat, 21 Nov 2026 18:56:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

## Preflight (OPTIONS) evidence

When the client sends a `PATCH` (toggling "Read") or a `POST`/`PUT` with a JSON body, the browser
first sends an `OPTIONS` preflight request, because the request goes to another origin
(`localhost:3000` instead of `localhost:5173`) and uses the method `PATCH`/`PUT` or the header
`Content-Type: application/json`. In the Network tab there are two rows for
`/api/books/1`: first `OPTIONS` with status `204 No Content`, then the real `PATCH` with `200 OK`.
The preflight's request headers are `Origin: http://localhost:5173`,
`Access-Control-Request-Method: PATCH` and `Access-Control-Request-Headers: content-type`, and the
response headers sent by the `cors` package are:

```
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: content-type
Vary: Origin, Access-Control-Request-Headers
```

The last request in the curl evidence above shows the same preflight sent by hand.

## Reasoning Questions

### 1. Parameters
The `id` identifies **which resource** the request is about, so it is part of the path
(`/api/books/3`): every book has its own URL, and `PUT`, `PATCH` and `DELETE` act on that URL.
`genre` and `sort` do not name a resource; they only change **how the list is shown**, so they are
optional query parameters on `/api/books`. If the id were in the query string
(`/api/books?id=3`), the URL would mean "the list, filtered by id", so a missing id would naturally
be an empty list (200) instead of a 404, and the routes for one book would no longer be separate
from the list route.

### 2. Body parsing
Experiment: I moved `app.use(express.json())` below the routes. After that `req.body` was
`undefined` inside the route, because the body had not been parsed yet when the handler ran. A
`POST /api/books` with a correct book answered `400 {"error":"Request body must be a JSON object"}`,
since my validation received `undefined` instead of an object. I moved the line back above the
routes.

### 3. One response
Experiment: I removed the `return` before `res.status(404).json(...)` in `GET /api/books/:id`.
For `/api/books/999` the client still received `404 {"error":"No book with id 999"}`, but the
handler kept running and reached `res.json(book)`, so the server printed
`Error [ERR_HTTP_HEADERS_SENT]: Cannot set headers after they are sent to the client`. A request
can only get one response; without `return` the code after the error response still runs and tries
to send a second one.

### 4. PUT and PATCH
`PATCH` is the better choice when the user ticks "Read" or picks a rating in the list: the client
sends only `{ "read": true }` or `{ "rating": 4 }` and the server keeps all the other fields.
`PUT` is the better choice in the edit form, where the user sees and submits the whole book: the
client sends the complete book and the server replaces it, so a field that is left out goes back to
its default (for example `read: false, rating: null`). The curl evidence shows both on book 7.

### 5. CORS
Experiment: I started the server with `CLIENT_ORIGIN=http://localhost:9999`. The page showed
"Could not load books: Failed to fetch" and "Could not load statistics: Failed to fetch", and the
browser console reported that the request was blocked by CORS policy because the
`Access-Control-Allow-Origin` header (`http://localhost:9999`) did not match the page's origin
(`http://localhost:5173`). The server still logged the requests (for example `GET /api/stats`) and
answered them: CORS is enforced by the **browser**, which receives the response but refuses to give
it to the page. `curl` is not a browser and does not apply CORS, so the same request with curl
still returned `200` with the statistics.

### 6. Validation
The client checks are only a convenience for the user; they run on a machine I do not control.
Anyone can call the API directly with curl, another program or the browser devtools and send any
body, and an old or buggy client could send wrong data too. The server is the only place that can
guarantee the stored data is valid (types, ranges, genres, the rating rule and no duplicates), so it
must validate every request again.

### 7. State
Experiment: I added a book and deleted another one, then restarted the server. After the restart
the list showed exactly the 6 seed books again: the added book was gone and the deleted one was
back. The data lives only in the memory of the Node process (the `books` variable in
`booksStore.js`), so it disappears when the process stops. To keep it, the data must be saved
outside the process, for example in a database or a file.

## Self-Study Notes

- **Building a query string safely with `URLSearchParams`:** in `api/books.js` I add only the
  filters that have a value with `params.set()` and use `params.toString()`. It encodes special
  characters, so a search like `C++ & Java` becomes `q=C%2B%2B+%26+Java` and cannot break the URL
  or add another parameter.
- **Comparing strings with `localeCompare`:** `a.localeCompare(b, undefined, { sensitivity: "base" })`
  returns a negative, zero or positive number, which is what a sort function needs, and ignores the
  difference between upper and lower case. I sort with `toSorted()` so the stored array is not
  changed.
- **`import.meta.env` and the `VITE_` prefix:** Vite replaces `import.meta.env.VITE_API_URL` with
  the value from `client/.env` at build time. Only variables that start with `VITE_` are exposed to
  the browser code, so secrets in the same file are not leaked by accident. `.env.example` documents
  the variable and `.env` is ignored by git.
- **An empty 204 response in Express 5:** `res.status(204).end()` sends the status with no body.
  On the client the shared `request()` helper returns `null` for 204 instead of calling
  `response.json()`, which would fail on an empty body.
- **Cancelling a fetch and `AbortError`:** each effect creates an `AbortController`, passes its
  `signal` to `fetch`, and calls `controller.abort()` in the cleanup. When the filters change
  quickly, the old request is cancelled and its promise rejects with an error whose `name` is
  `"AbortError"`; I ignore that error so an old response never overwrites a newer one.

## Challenges

- While pasting the sort helpers into `server.js`, the cursor was in the middle of the
  `CLIENT_ORIGIN` line, so the URL string was split in two and the server stopped with
  `SyntaxError: Invalid or unexpected token`. I rebuilt the line.
- I pasted the DELETE, stats and crash routes into the middle of the PATCH handler. There was no
  syntax error, but `/api/stats` returned 404 because it was only registered when a PATCH ran. I
  moved the rest of the PATCH body back into its handler.
- In the client I overwrote the `API_URL` line in `api/books.js` and mixed up state and functions in
  `App.jsx` (one hook was missing and `BookList` ended up after `export default`). I fixed them and
  checked with `npm run build` and the linter.
- During the CORS experiment the new server closed immediately because an old `npm run dev` in
  another terminal was still using port 3000, and my code still printed "Server is running". I now
  check the error in the `app.listen` callback and print
  `Could not start the server on port 3000: listen EADDRINUSE`.
- I ran `npm run dev` in the root folder instead of `server/` and got `Could not read package.json`.
- `git push` failed with "Repository not found" until I created the repository on GitHub.

## Assignment 10 Testing Evidence
## Reasoning Questions

### 1. Persistence

The API reported [before] books before restarting Express and [after] after restarting it. In a separate Compose project, my test record count went from 1 to 1 after `down` and `up -d`, then to 0 after `down -v` and `up -d` without reseeding. The `mongo-data` volume mounted at `/data/db` keeps MongoDB data across container recreation, and `down -v` removes that volume.

### 2. Unique indexes

Creating the same book twice produced a `MongoServerError` with code `11000`. The `unique` option creates a database index that enforces uniqueness when MongoDB writes the record. The API translates that error code into HTTP `409`.

### 3. Update validators

Without update options, the stored year was [observed year]. With `runValidators: true`, I observed [error name and year stored afterward]. The API uses find → change → `save()` so validation runs on the book document and the rating rule can inspect `read`, even when a PATCH only sends one of those fields.

### 4. Invalid ID and missing document

A malformed ID cannot be cast to an ObjectId, so the API rejects it before querying and returns `400`. A well-formed ID can be queried, but `findById()` returns `null` when no document matches, so the API returns `404`.

### 5. Embedding and referencing

Tags are short strings that are usually read and edited with their book, so I store them in the book document. An author can be shared by many books, so each book stores an author ID. If tags gained their own descriptions and had to be renamed across all books, I would consider storing them as separate documents.

### 6. Referential integrity and populate

After bypassing the API's integrity check for a temporary author, the book endpoint returned [HTTP status and author field], while the stored author ID was [observed result]. With the query limit set to ten, Mongoose returned [book count] books and logged [query count and names]. The paginated API also runs a separate count query for `X-Total-Count`.

### 7. Secrets and configuration

`server/.env.example` is committed and documents the local connection string. My `server/.env` holds the actual configuration and is ignored by Git. A classmate can copy the example and change `MONGODB_URI`, or a hosting provider can supply that variable in its environment without changing the code.

### HTTP responses captured with `curl --include`

```text

--- Filtered list and X-Total-Count ---
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
X-Total-Count: 3
Content-Type: application/json; charset=utf-8
Content-Length: 291
ETag: W/"123-zl8hn+G/0K1jJJFaJZpnZJUWeYU"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"A Wizard of Earthsea","author":{"name":"Ursula Le Guin","id":"6b0b14a0889a4c65e247793d"},"year":1968,"genre":"fantasy","read":true,"rating":5,"tags":["magic","classic"],"createdAt":"2026-11-28T17:51:28.084Z","updatedAt":"2026-11-28T17:51:28.084Z","id":"6b0b14a0889a4c65e2477941"}]

--- Stats before creation ---
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-yDiw99voRi55WfVcA8tOZR6gQEo"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":2,"unread":6,"averageRating":4.5,"byGenre":{"fantasy":3,"fiction":1,"science":2,"history":2}}

--- Create book ---
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b0b1e5deb7b931f3abd54df
Content-Type: application/json; charset=utf-8
Content-Length: 280
ETag: W/"118-p2KgsSbmxjeR2PdF/Nou4pPL6K0"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"README evidence b5306581","author":{"name":"Ursula Le Guin","id":"6b0b14a0889a4c65e247793d"},"year":2020,"genre":"fantasy","read":false,"rating":null,"tags":[],"createdAt":"2026-11-28T18:33:01.465Z","updatedAt":"2026-11-28T18:33:01.465Z","id":"6b0b1e5deb7b931f3abd54df"}

--- Stats after creation ---
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-uNqehrIyjNE1s7XYBA6WnFUICtQ"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":9,"read":2,"unread":7,"averageRating":4.5,"byGenre":{"fantasy":4,"fiction":1,"science":2,"history":2}}

--- Book with populated author ---
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 280
ETag: W/"118-p2KgsSbmxjeR2PdF/Nou4pPL6K0"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"README evidence b5306581","author":{"name":"Ursula Le Guin","id":"6b0b14a0889a4c65e247793d"},"year":2020,"genre":"fantasy","read":false,"rating":null,"tags":[],"createdAt":"2026-11-28T18:33:01.465Z","updatedAt":"2026-11-28T18:33:01.465Z","id":"6b0b1e5deb7b931f3abd54df"}

--- Invalid body ---
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 125
ETag: W/"7d-8gsCPzj3xt8CWRKVsb6TPmrBSHw"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Path `title` is required.","Path `author` is required.","Path `year` is required."]}

--- Rating on an unread book ---
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 104
ETag: W/"68-8DkDdJ5/YyKgwl9Tc6cFu6c61NQ"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating must be an integer and is only allowed for read books"]}

--- Malformed book ID ---
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-goxCJhkaRe4RNY94h7BDI5WMAnE"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book id"}

--- Valid ID with no matching book ---
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sat, 28 Nov 2026 18:33:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}

--- Author ID does not exist ---
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 33
ETag: W/"21-jqjIm7gflH5qz/cWGbdYXRXiACw"
Date: Sat, 28 Nov 2026 18:33:02 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Author does not exist"}

--- Duplicate title with different casing ---
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 53
ETag: W/"35-U5N6jK++59fV+OHV/tk2IbHs7BU"
Date: Sat, 28 Nov 2026 18:33:02 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A record with these values already exists"}

--- Delete author with books ---
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 39
ETag: W/"27-2HbbHal22hg7G3pEwl3ikKKyG6s"
Date: Sat, 28 Nov 2026 18:33:02 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This author still has books"}

--- Delete temporary book ---
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Date: Sat, 28 Nov 2026 18:33:02 GMT
Connection: keep-alive
Keep-Alive: timeout=5


--- Delete the same book again ---
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sat, 28 Nov 2026 18:33:02 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### MongoDB inspection with `mongosh`

`db.books.findOne()` shows that a book stores its author as an ObjectId. `db.authors.findOne()` shows the referenced author document. `db.books.getIndexes()` shows the unique compound index on `title` and `author`. Its collation strength of 2 makes title comparison case-insensitive.

```text
{
  _id: ObjectId('6b0b14a0889a4c65e2477941'),
  title: 'A Wizard of Earthsea',
  author: ObjectId('6b0b14a0889a4c65e247793d'),
  year: 1968,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [
    'magic',
    'classic'
  ],
  __v: 0,
  createdAt: ISODate('2026-11-28T17:51:28.084Z'),
  updatedAt: ISODate('2026-11-28T17:51:28.084Z')
}
{
  _id: ObjectId('6b0b14a0889a4c65e247793d'),
  name: 'Ursula Le Guin',
  born: 1929,
  __v: 0,
  createdAt: ISODate('2026-11-28T17:51:28.079Z'),
  updatedAt: ISODate('2026-11-28T17:51:28.079Z')
}
[
  {
    v: 2,
    key: {
      _id: 1
    },
    name: '_id_'
  },
  {
    v: 2,
    key: {
      title: 1,
      author: 1
    },
    name: 'title_1_author_1',
    unique: true,
    collation: {
      locale: 'en',
      caseLevel: false,
      caseFirst: 'off',
      strength: 2,
      numericOrdering: false,
      alternate: 'non-ignorable',
      maxVariable: 'punct',
      normalization: false,
      backwards: false,
      version: '57.1'
    }
  }
]
```
