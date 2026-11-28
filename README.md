# Assignment 10 — Reading List

A React reading list with an Express API and MongoDB. Each book stores its tags and references an author by ID.

## Install and run

Use Node.js 24, npm, and Docker Desktop with Docker Compose. Start Docker Desktop and open a PowerShell terminal at the repository root.

```powershell
docker compose up -d
```

MongoDB listens on `127.0.0.1:27017` and stores its data in the `mongo-data` volume.

### Server

From the repository root:

```powershell
cd server
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run seed
npm start
```

`npm run seed` replaces the stored books and authors with sample data. The server loads `.env` and defaults to `PORT=3000`, `CLIENT_ORIGIN=http://localhost:5173`, and `MONGODB_URI=mongodb://127.0.0.1:27017/readinglist`. Use `npm run dev` for watch mode.

### Client

In a second terminal opened at the repository root:

```powershell
cd client
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open `http://localhost:5173`. `VITE_API_URL` defaults to `http://localhost:3000`.

## File organization

- `compose.yaml` runs MongoDB with a named volume.
- `server/server.js` connects to MongoDB and handles Express requests.
- `server/models/` contains the schemas, indexes, and shared JSON transform.
- `server/seed.js` loads sample authors and books.
- `client/src/api/` contains the shared Fetch helper and API modules.
- `client/src/App.jsx` and `client/src/components/` contain the React interface.

## Sorting by rating

Unrated books store `null`. MongoDB sorts `null` before numbers in ascending order, so unrated books appear first with `order=asc` and last with `order=desc`.

## Reasoning Questions

### 1. Persistence

The API reported [before] books before restarting Express and [after] after restarting it. In a separate Compose project, my test record count went from 1 to 1 after `down` and `up -d`, then to 0 after `down -v` and `up -d` without reseeding. The `mongo-data` volume mounted at `/data/db` keeps MongoDB data across container recreation, and `down -v` removes that volume.

### 2. Unique indexes

Creating the same book twice produced a `MongoServerError` with code `11000`. The `unique` option creates a database index that enforces uniqueness when MongoDB writes the record. The API translates that error code into HTTP `409`.

### 3. Update validators

Without update options, the stored year was `2027`. With `runValidators: true`, I observed a `ValidationError`, and the stored year remained `2020`. The API uses find → change → `save()` so validation runs on the book document and the rating rule can inspect `read`, even when a PATCH only sends one of those fields.

### 4. Invalid ID and missing document

A malformed ID cannot be cast to an ObjectId, so the API rejects it before querying and returns `400`. A well-formed ID can be queried, but `findById()` returns `null` when no document matches, so the API returns `404`.

### 5. Embedding and referencing

Tags are short strings that are usually read and edited with their book, so I store them in the book document. An author can be shared by many books, so each book stores an author ID. If tags gained their own descriptions and had to be renamed across all books, I would consider storing them as separate documents.

### 6. Referential integrity and populate

After deleting the temporary author directly in MongoDB, I got HTTP `200` with `author: null`. The original author ID was still stored in the book. With a limit of ten, I got eight books and saw two queries in the Mongoose log: `books.find` and `authors.find`. The paginated API runs an additional count query for `X-Total-Count`.

### 7. Secrets and configuration

`server/.env.example` is committed and documents the local connection string. My `server/.env` holds the actual configuration and is ignored by Git. A classmate can copy the example and change `MONGODB_URI`, or a hosting provider can supply that variable in its environment without changing the code.

## Assignment 10 Testing Evidence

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

## Self-Study

- **Case-insensitive uniqueness.** I used a unique compound index on `title` and `author` with English collation at strength 2. In the HTTP test, posting the same title in uppercase for the same author returned `409`. [MongoDB case-insensitive indexes](https://www.mongodb.com/docs/manual/core/index-case-insensitive/)
- **ObjectId checks.** `isValidObjectId()` accepts values Mongoose can cast. `isObjectIdOrHexString()` is stricter, so I used it for route IDs and the author filter. [Mongoose ObjectId helpers](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.isObjectIdOrHexString())
- **Query logging and populate.** I enabled Mongoose debug logging in the experiment. For the book list, I saw one `books.find` and one `authors.find`. The second query fetched the authors for the list together. [Mongoose debug option](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.set())
- **Lean queries and JSON.** `lean()` returns plain objects and skips creating Mongoose documents. I left it off the book queries that return JSON so the schema's `toJSON` transform runs and exposes `id`. [Mongoose lean queries](https://mongoosejs.com/docs/tutorials/lean.html)
- **Statistics.** MongoDB can group documents with `$group`. For this small dataset, I chose to select just `read`, `rating`, and `genre` and calculate the totals in JavaScript. [MongoDB `$group`](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/)
- **Compose logs.** `docker compose logs mongo` shows output from the MongoDB service. It helps diagnose MongoDB startup when the container is present. [Docker Compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/)

## Challenges

- Docker Compose initially could not connect to the Docker Desktop engine. Once Docker Desktop reported that its engine was running, the MongoDB container started and `mongosh` returned `{ ok: 1 }`.
- Mongoose rejected valid years when I supplied a function as the numeric `max` option. Using the numeric result of `new Date().getFullYear()` fixed validation in both schemas.
- While moving the book routes to MongoDB, a create request returned a numeric ID from the old in-memory handler. Replacing that handler and restarting Express made the endpoint return a MongoDB ID and a populated author.
