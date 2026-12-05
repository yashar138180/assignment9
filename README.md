# Assignment 11 — Reading List

A multi-user reading list with a React client, an Express API, and MongoDB. Users register and sign in with a JWT. Books and statistics are private to the owner. Authors are shared, and administrators can edit or delete them.

## Install and run

Use Node.js 24 LTS, npm, and Docker Desktop with Docker Compose. From the repository root:

```powershell
docker compose up -d
npm --prefix server ci
npm --prefix client ci
if (-not (Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
if (-not (Test-Path client/.env)) { Copy-Item client/.env.example client/.env }
```

Generate a random signing secret with `node -p "require('node:crypto').randomBytes(32).toString('hex')"` and set `JWT_SECRET` in `server/.env`. Set local test passwords in the same file if you use either seed command. Keep real values in the ignored `.env` files.

| Variable | Purpose |
| --- | --- |
| `PORT` | Express port, default `3000` |
| `CLIENT_ORIGIN` | Allowed browser origin, default `http://localhost:5173` |
| `MONGODB_URI` | MongoDB URI, default `mongodb://127.0.0.1:27017/readinglist` |
| `JWT_SECRET` | Required HS256 signing secret, at least 32 characters |
| `JWT_EXPIRES_IN` | Token lifetime, default `1h`. Include a unit, such as `30m` |
| `SEED_PASSWORD` | Local password for the three fixture accounts |
| `ADMIN_EMAIL` and `ADMIN_PASSWORD` | Credentials for the account managed by `seed-admin` |
| `VITE_API_URL` | API base URL in `client/.env`, default `http://localhost:3000` |

If you are reusing the Assignment 10 database, start the server once so it creates the new owner/title/author index. Verify it with `db.books.getIndexes()` in `mongosh`. If both indexes are present, remove only the old index using `db.books.dropIndex('title_1_author_1')`. Existing books without an owner remain in the database and are excluded from users’ lists and statistics.

For sample data, run `npm --prefix server run seed`. It clears the books, authors, and users collections in the selected database, then creates four authors, eight books, and the accounts `reader-one@example.test`, `reader-two@example.test`, and `seed-admin@example.test`. All three use `SEED_PASSWORD`. To create or update just the administrator configured by `ADMIN_EMAIL` and `ADMIN_PASSWORD`, run `npm --prefix server run seed-admin`.

Start these in separate terminals:

```powershell
npm --prefix server start
npm --prefix client run dev
```

Open `http://localhost:5173`. The API listens on `http://localhost:3000`, and Docker publishes MongoDB on `127.0.0.1:27017`.

## File organization

- `compose.yaml` defines the MongoDB container.
- `server/server.js` configures Express, registers routes and middleware, and connects to MongoDB. `server/models/` contains the Mongoose schemas and a shared JSON transform.
- `server/middleware/auth.js` verifies JWTs and checks roles. `server/seed.js` and `server/seed-admin.js` create local data and accounts.
- `client/src/api/` contains the shared Fetch helper and API functions. `AuthContext.jsx` manages the session, `ProtectedRoute.jsx` guards the books view, and `pages/LoginPage.jsx` handles login and registration. The existing `App.jsx` is the books view.

## Middleware order

1. The request logger attaches a response-finish listener before routes and middleware can end a request.
2. CORS runs early so a browser preflight can complete without a bearer token.
3. `express.json()` parses request bodies before the handlers need them.
4. Registration and login are public. After them, prefix middleware protects `/api/me`, `/api/books`, `/api/authors`, and `/api/stats`.
5. Route middleware checks the administrator role where needed and validates `:id` before database lookups.
6. The JSON fallback answers unmatched routes. The four-argument error handler maps parsing and database errors and sends generic unexpected errors.

## Assignment 11 Testing Evidence

### Browser CORS preflight

After signing in, Edge DevTools showed an `OPTIONS` request to
`/api/books?order=asc&page=1&limit=5`. The request included
`Access-Control-Request-Method: GET` and
`Access-Control-Request-Headers: authorization`.

The response was `204 No Content`. It included
`Access-Control-Allow-Origin: http://localhost:5173`,
`Access-Control-Allow-Headers: authorization`, and
`Access-Control-Allow-Methods` including `GET`.
The subsequent authenticated `GET` returned `200 OK`.

### HTTP responses captured with `curl --include`

The JWT in the successful login response is redacted.

#### Register a user

~~~http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 173
ETag: W/"ad-dDvyeut1nqP2kFwp+Z5q5+zSiXg"
Date: Sat, 05 Dec 2026 17:19:54 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"evidence-a-1796491193723@example.test","role":"user","createdAt":"2026-12-05T17:19:54.110Z","updatedAt":"2026-12-05T17:19:54.110Z","id":"6b1447b98193fe5d29ce6a0b"}
~~~

#### Register with an extra admin role

~~~http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 173
ETag: W/"ad-SS2o7rXSXXdHfAW4E+Mh4gBs6DA"
Date: Sat, 05 Dec 2026 17:19:54 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"evidence-b-1796491193723@example.test","role":"user","createdAt":"2026-12-05T17:19:54.324Z","updatedAt":"2026-12-05T17:19:54.324Z","id":"6b1447ba8193fe5d29ce6a0c"}
~~~

#### Duplicate email

~~~http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 53
ETag: W/"35-U5N6jK++59fV+OHV/tk2IbHs7BU"
Date: Sat, 05 Dec 2026 17:19:54 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A record with these values already exists"}
~~~

#### Invalid registration

~~~http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 71
ETag: W/"47-UNHpw4rHUJ6248ux4wqKxArHuQY"
Date: Sat, 05 Dec 2026 17:19:54 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Password must be at least 8 characters and at most 72 bytes"}
~~~

#### Log in

~~~http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 361
ETag: W/"169-cbIpOPmkVxbmAum8LLZtK/1lhm8"
Date: Sat, 05 Dec 2026 17:19:54 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"[redacted]","user":{"email":"evidence-a-1796491193723@example.test","role":"user","createdAt":"2026-12-05T17:19:54.110Z","updatedAt":"2026-12-05T17:19:54.110Z","id":"6b1447b98193fe5d29ce6a0b"}}
~~~

#### Log in with the wrong password

~~~http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
~~~

#### Log in with an unknown email

~~~http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
~~~

#### Read current user

~~~http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 173
ETag: W/"ad-dDvyeut1nqP2kFwp+Z5q5+zSiXg"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"evidence-a-1796491193723@example.test","role":"user","createdAt":"2026-12-05T17:19:54.110Z","updatedAt":"2026-12-05T17:19:54.110Z","id":"6b1447b98193fe5d29ce6a0b"}
~~~

#### Read current user without a token

~~~http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
~~~

#### Read current user with a malformed bearer token

~~~http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
~~~

#### Create a book with another owner supplied in the body

~~~http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b1447bb8193fe5d29ce6a0e
Content-Type: application/json; charset=utf-8
Content-Length: 317
ETag: W/"13d-DVEMSBVbbsRsENxsXEeKzpdd04k"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"README Evidence 1796491193723","owner":"6b1447b98193fe5d29ce6a0b","author":{"name":"Barbara Tuchman","id":"6b0b14a0889a4c65e2477940"},"year":2020,"genre":"fiction","read":true,"rating":5,"tags":[],"createdAt":"2026-12-05T17:19:55.788Z","updatedAt":"2026-12-05T17:19:55.788Z","id":"6b1447bb8193fe5d29ce6a0e"}
~~~

#### Read a book owned by another user

~~~http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
~~~

#### Regular user attempts to delete an author

~~~http
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 21
ETag: W/"15-TLNzmZqKxaTuFdX/dVWWPBu44/c"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Forbidden"}
~~~

#### Statistics for the first user

~~~http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 73
ETag: W/"49-hAVBnUPRoGWWhf84uLtq3ALN/P8"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":1,"read":1,"unread":0,"averageRating":5,"byGenre":{"fiction":1}}
~~~

#### Statistics for the second user

~~~http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 65
ETag: W/"41-wWLfxawLM9q6zhCaStDyOgegyxY"
Date: Sat, 05 Dec 2026 17:19:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":0,"read":0,"unread":0,"averageRating":null,"byGenre":{}}
~~~

#### Tampered JWT

The role in a valid token was changed to `admin` while retaining the original signature.

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sat, 05 Dec 2026 17:21:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

#### Expired JWT

A test token was signed with a one-second lifetime and sent to `/api/me` after two seconds.

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sat, 05 Dec 2026 17:21:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

#### Administrator attempts to delete an author with books

The administrator passed the role check. The API returned `409` because books still referenced the author. The regular-user `403` appears above.

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 39
Date: Sat, 05 Dec 2026 13:41:31 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This author still has books"}
```

### MongoDB inspection

The user document contains a bcrypt hash in `passwordHash` and has no plaintext `password` field. The hash is redacted. The book stores `owner` and `author` as `ObjectId` references.

```javascript
// db.users.findOne()
{
  _id: ObjectId('6b141626d54a7e8ecefdac19'),
  email: 'reader-one@example.test',
  passwordHash: '[redacted]',
  role: 'user',
  __v: 0,
  createdAt: ISODate('2026-12-05T13:48:22.404Z'),
  updatedAt: ISODate('2026-12-05T13:48:22.404Z')
}

// db.books.findOne()
{
  _id: ObjectId('6b141626d54a7e8ecefdac20'),
  title: 'A Wizard of Earthsea',
  owner: ObjectId('6b141626d54a7e8ecefdac19'),
  author: ObjectId('6b141626d54a7e8ecefdac1c'),
  year: 1968,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: ['magic', 'classic'],
  __v: 0,
  createdAt: ISODate('2026-12-05T13:48:22.411Z'),
  updatedAt: ISODate('2026-12-05T13:48:22.411Z')
}
```

## Assignment 11 Reasoning Questions

#### 1. Middleware order

With `cors` registered after `requireAuth` for `/api/books`, the browser
reported `TypeError: Failed to fetch`. I reproduced the preflight with
curl and confirmed that `OPTIONS` returned `401 Unauthorized` without
an `Access-Control-Allow-Origin` header. The preflight asks whether
the browser may send the `Authorization` header and does not carry
the bearer token itself. Authentication therefore rejected the preflight
first, so the browser did not send the GET request.

#### 2. Hashing

I measured 43 ms at bcrypt cost 10 and 684 ms at cost 14 on my
computer, roughly a 16-fold increase. Bcrypt's adjustable cost makes
each offline password guess more expensive than a fast SHA-256 hash.
A higher cost also makes each password check on the login route
take longer.

#### 3. JWT tampering

Changing the token's role while keeping its original signature produced `401 Unauthorized`. `jwt.decode` would have parsed and returned the altered role because decoding does not check the signature. The API instead verifies the token and reads the current role from MongoDB before authorizing an action.

#### 4. Status codes

`GET /api/me` without a bearer token returns `401` because the caller has not authenticated, and there is no resource or role decision to make yet. A signed-in regular user deleting an author receives `403` because the account is known but lacks the required role. A user reading someone else's book receives `404` because the book is absent from that user's collection, and `403` would disclose that it exists while `401` would falsely imply that authentication failed.

#### 5. Login messages

Wrong passwords and unknown emails returned the same 401 status,
WWW-Authenticate header, and error message. Across five attempts per
case, the median response times were about 210 ms and 198 ms,
respectively. The dummy hash gives both paths a bcrypt comparison,
but database work and normal timing variation can still differ.
Five attempts per case are too few to tell whether the difference
is consistent.

#### 6. Logout

After I clicked Log out, the browser redirected to `/login` and stayed
there after a refresh. I sent the same separately issued JWT for that
account to `/api/me` before and after browser logout, and both requests
returned `200 OK`. Logout clears the browser session, while the server
continues to accept valid tokens until they expire. Immediate revocation
would require a server-side mechanism, such as a token denylist.

#### 7. Token storage

The client stores the token and user in `localStorage`, where injected same-origin JavaScript could read them during an XSS attack. An `HttpOnly` cookie would block JavaScript from reading the token, while the browser would still attach the cookie to requests. That automatic attachment introduces a need to consider CSRF protections.

## Assignment 11 Self-Study

- bcrypt uses at most the first 72 bytes of a password. Registration checks character count for the minimum and UTF-8 byte count for the maximum. The seed scripts apply the same length rules. [bcrypt documentation](https://github.com/kelektiv/node.bcrypt.js#security-issues-and-concerns)
- A dummy hash at cost 12 makes login perform a bcrypt comparison even when an email has no matching user. The timing experiment shows why comparable work reduces a timing signal without guaranteeing indistinguishable request times. [bcrypt comparison API](https://github.com/kelektiv/node.bcrypt.js#with-promises)
- `randomBytes(32)` creates 32 random bytes. Hex encoding makes the secret easy to place in an environment file. [Node.js crypto documentation](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback)
- The verifier allows only HS256. The library reports expired tokens with `TokenExpiredError` and malformed or invalid signatures with JWT errors. A one-second expiration made it possible to test expiry locally. [jsonwebtoken documentation](https://github.com/auth0/node-jsonwebtoken#jwtverifytoken-secretorpublickey-options-callback)
- A `401` response carries a `WWW-Authenticate` challenge to indicate the expected authentication scheme. This API uses `Bearer`. [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#name-www-authenticate)
- A refresh token can be exchanged for a fresh access token after expiry. This app implements expiring access tokens and sign-in, with refresh tokens left as a design topic. [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5)

## Assignment 11 Challenges

Docker Desktop was initially stopped, so the server could not connect to MongoDB. Starting Docker and bringing up the Compose service fixed the connection. The old global book index also had to be removed after verifying the new owner-specific index. The CORS experiment showed that a browser preflight stops at authentication when the middleware is registered in the wrong order.

## Assignment 10 archive

### Sorting by rating

Unrated books store `null`. MongoDB sorts `null` before numbers in ascending order, so unrated books appear first with `order=asc` and last with `order=desc`.

### Assignment 10 Reasoning Questions

#### 1. Persistence

The API reported 8 books before restarting Express and 8 after restarting it. In a separate Compose project, my test record count went from 1 to 1 after `down` and `up -d`, then to 0 after `down -v` and `up -d` without reseeding. The `mongo-data` volume mounted at `/data/db` keeps MongoDB data across container recreation, and `down -v` removes that volume.

#### 2. Unique indexes

Creating the same book twice produced a `MongoServerError` with code `11000`. The `unique` option creates a database index that enforces uniqueness when MongoDB writes the record. The API translates that error code into HTTP `409`.

#### 3. Update validators

Without update options, the stored year was `2027`. With `runValidators: true`, I observed a `ValidationError`, and the stored year remained `2020`. The API uses find → change → `save()` so validation runs on the book document and the rating rule can inspect `read`, even when a PATCH only sends one of those fields.

#### 4. Invalid ID and missing document

A malformed ID cannot be cast to an ObjectId, so the API rejects it before querying and returns `400`. A well-formed ID can be queried, but `findById()` returns `null` when no document matches, so the API returns `404`.

#### 5. Embedding and referencing

Tags are short strings that are usually read and edited with their book, so I store them in the book document. An author can be shared by many books, so each book stores an author ID. If tags gained their own descriptions and had to be renamed across all books, I would consider storing them as separate documents.

#### 6. Referential integrity and populate

After deleting the temporary author directly in MongoDB, I got HTTP `200` with `author: null`. The original author ID was still stored in the book. With a limit of ten, I got eight books and saw two queries in the Mongoose log: `books.find` and `authors.find`. The paginated API runs an additional count query for `X-Total-Count`.

#### 7. Secrets and configuration

`server/.env.example` is committed and documents the local connection string. My `server/.env` holds the actual configuration and is ignored by Git. A classmate can copy the example and change `MONGODB_URI`, or a hosting provider can supply that variable in its environment without changing the code.

### Assignment 10 Testing Evidence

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

### Self-Study

- **Case-insensitive uniqueness.** I used a unique compound index on `title` and `author` with English collation at strength 2. In the HTTP test, posting the same title in uppercase for the same author returned `409`. [MongoDB case-insensitive indexes](https://www.mongodb.com/docs/manual/core/index-case-insensitive/)
- **ObjectId checks.** `isValidObjectId()` accepts values Mongoose can cast. `isObjectIdOrHexString()` is stricter, so I used it for route IDs and the author filter. [Mongoose ObjectId helpers](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.isObjectIdOrHexString())
- **Query logging and populate.** I enabled Mongoose debug logging in the experiment. For the book list, I saw one `books.find` and one `authors.find`. The second query fetched the authors for the list together. [Mongoose debug option](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.set())
- **Lean queries and JSON.** `lean()` returns plain objects and skips creating Mongoose documents. I left it off the book queries that return JSON so the schema's `toJSON` transform runs and exposes `id`. [Mongoose lean queries](https://mongoosejs.com/docs/tutorials/lean.html)
- **Statistics.** MongoDB can group documents with `$group`. For this small dataset, I chose to select just `read`, `rating`, and `genre` and calculate the totals in JavaScript. [MongoDB `$group`](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/)
- **Compose logs.** `docker compose logs mongo` shows output from the MongoDB service. It helps diagnose MongoDB startup when the container is present. [Docker Compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/)

### Challenges

- Docker Compose initially could not connect to the Docker Desktop engine. Once Docker Desktop reported that its engine was running, the MongoDB container started and `mongosh` returned `{ ok: 1 }`.
- Mongoose rejected valid years when I supplied a function as the numeric `max` option. Using the numeric result of `new Date().getFullYear()` fixed validation in both schemas.
- While moving the book routes to MongoDB, a create request returned a numeric ID from the old in-memory handler. Replacing that handler and restarting Express made the endpoint return a MongoDB ID and a populated author.
