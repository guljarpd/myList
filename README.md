# My List Service

Backend service implementing the "My List" feature for an OTT platform, built with TypeScript, Express, and MongoDB. Provides APIs to add, remove, and list saved items with high performance.

## Setup
- Ensure Node.js 20+ and MongoDB are available.
- Copy `.env.example` to `.env` and set values.
- Install dependencies: `npm install`
- Seed local data: `npm run seed`
- Start dev server: `npm run dev` (server on http://localhost:4000)

## APIs
- Authentication
  - POST `/api/auth/signup` body `{ "name": "<name>", "email": "<email>", "password": "<password>" }` → `{ token, refreshToken, userId }`
  - POST `/api/auth/login` body `{ "email": "<email>", "password": "<password>" }` → `{ token, refreshToken, userId }`
  - POST `/api/auth/refresh` body `{ "refreshToken": "<refreshToken>" }` → `{ token, refreshToken }`
  - POST `/api/auth/logout` header `Authorization: Bearer <token>` → `204`
- Content Listing
  - GET `/api/content?type=movie|tvshow|all&limit=20&cursor=<cursor>&q=<search>` header `Authorization: Bearer <token>` → `{ items: [{ id, title, type }], nextCursor }`
- My List (protected)
  - POST `/api/my-list` header `Authorization: Bearer <token>` body `{ "contentId": "<id>", "contentType": "movie"|"tvshow" }` → `{ ok: true }`
  - DELETE `/api/my-list/:contentId` header `Authorization: Bearer <token>` → `204`
  - GET `/api/my-list?limit=20&cursor=<cursor>` header `Authorization: Bearer <token>` → `{ items: [...], nextCursor }`

## Design Choices
- MyListItem collection with indexes: unique `(userId, contentId)` prevents duplicates; `(userId, createdAt)` enables fast cursor pagination.
- Cursor-based pagination on `createdAt` reduces scan and supports efficient infinite scroll.
- Lean queries and projection limit document size; Express handlers avoid heavy work.
- Optional Redis cache for the list endpoint keyed by user+cursor+limit; fallback to in-memory LRU for single-instance deployments.
- Validation ensures content exists before adding, using Movie/TVShow collections.

## Performance
- List queries use indexed filters and sort to achieve sub-10ms on warm caches and typical data sizes. Cache TTL 30s configurable; indexes minimize disk I/O.

## Testing
- Integration tests using Jest, Supertest, and `mongodb-memory-server` cover success and error paths.
- Run: `npm test`

## Assumptions
- JWT-based auth with access and refresh tokens; all APIs except `/health` require `Authorization: Bearer <token>`.
- Movies and TV shows identified by stable string IDs; discover via `/api/content`.
- Redis optional via `REDIS_URL`; if absent, uses process-local LRU; access-token blocklist requires Redis.

## cURL Examples
- Health:

```bash
curl http://localhost:4001/health
```

- Response:

```json
{ "status": "ok" }
```

- Signup:

```bash
curl -X POST http://localhost:4001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","password":"password123"}'
```

- Response:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "userId": "695dfa671c4eac2be769ff5a"
}
```

- Login:

```bash
curl -X POST http://localhost:4001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password123"}'
```

- Response:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2OTVkZmVmMzg3ZjYzNTJlM2I0MGMwYjgiLCJpYXQiOjE3Njc3NzA4MTQsImV4cCI6MTc2Nzc3MTcxNCwianRpIjoicTBzajgxdGQ3cGQ3eDk4a2R5enVnIn0.kgLzLnBlK6AN8eB5sYM9y_AZP4en61XXylLYSu1qfzI",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2OTVkZmVmMzg3ZjYzNTJlM2I0MGMwYjgiLCJqdGkiOiJkYTBmZ3Y0aWNuN2lvbm9qb2pnNnluIiwiaWF0IjoxNzY3NzcwODE0LCJleHAiOjE3NjgzNzU2MTR9.djOtH7ohxPOSMa5L29JZpMmhjRJyGTNNJm9hLFSuu0Q",
  "userId": "695dfef387f6352e3b40c0b8"
}
```

- Refresh:

```bash
curl -X POST http://localhost:4001/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"<refreshToken>"}'
```

- Response:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2OTVkZmVmMzg3ZjYzNTJlM2I0MGMwYjgiLCJpYXQiOjE3Njc3NzA5NzksImV4cCI6MTc2Nzc3MTg3OSwianRpIjoiOWYyZmprazl6enMzNmZzdWF1YXM1NyJ9._j1s8PyFSe2SKMe1y7hHnabx6fB61rKqyR4T_GMmn9Q",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2OTVkZmVmMzg3ZjYzNTJlM2I0MGMwYjgiLCJqdGkiOiIycGNjcXRqY2NwaHI4OTA3bmtmZHNyIiwiaWF0IjoxNzY3NzcwOTc5LCJleHAiOjE3NjgzNzU3Nzl9._uh57tBOQyiD8Nh5mFOMcR4QEUy2xF7eMRiUrnyH09Q"
}
```

- Logout:

```bash
curl -X POST http://localhost:4001/api/auth/logout \
  -H "Authorization: Bearer <token>"
```

- Response: HTTP 204 No Content

- List Content (merged movies and TV shows):

```bash
curl "http://localhost:4001/api/content?limit=20" \
  -H "Authorization: Bearer <token>"
```

- Response:

```json
{
  "items": [
    { "id": "t050", "title": "TV Show 50", "type": "tvshow" },
    { "id": "m050", "title": "Movie 50", "type": "movie" },
    { "id": "t049", "title": "TV Show 49", "type": "tvshow" },
    { "id": "m049", "title": "Movie 49", "type": "movie" },
    { "id": "t048", "title": "TV Show 48", "type": "tvshow" }
  ],
  "nextCursor": "2026-01-07T06:36:35.613Z|695dfef387f6352e3b40c17a"
}
```

- List Content by type:

```bash
curl "http://localhost:4001/api/content?type=movie&limit=20" \
  -H "Authorization: Bearer <token>"
```

- Sample Response:

```json
{
  "items": [
    { "id": "m050", "title": "Movie 50", "type": "movie" },
    { "id": "m049", "title": "Movie 49", "type": "movie" }
  ],
  "nextCursor": "..."
}
```

- Search Content:

```bash
curl "http://localhost:4001/api/content?q=action&limit=10" \
  -H "Authorization: Bearer <token>"
```

- Sample Response:

```json
{
  "items": [
    { "id": "t048", "title": "TV Show 48", "type": "tvshow" }
  ],
  "nextCursor": "..."
}
```

- Paginate Content:

```bash
curl "http://localhost:4001/api/content?limit=20&cursor=<cursor>" \
  -H "Authorization: Bearer <token>"
```

- Sample Response:

```json
{
  "items": [
    { "id": "t047", "title": "TV Show 47", "type": "tvshow" }
  ],
  "nextCursor": "..."
}
```

- Add to My List:

```bash
curl -X POST http://localhost:4001/api/my-list \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"contentId":"m001","contentType":"movie"}'
```

- Response:

```json
{
  "item": { "contentId": "m001", "contentType": "movie" }
}
```

- List My List:

```bash
curl "http://localhost:4001/api/my-list?limit=20" \
  -H "Authorization: Bearer <token>"
```

- Response:

```json
{
  "items": [
    { "contentId": "t050", "contentType": "tvshow", "addedOn": "2026-01-07T07:27:49.288Z" }
  ],
  "nextCursor": null
}
```

- Paginate My List:

```bash
curl "http://localhost:4001/api/my-list?limit=20&cursor=<cursor>" \
  -H "Authorization: Bearer <token>"
```

- Sample Response:

```json
{
  "items": [],
  "nextCursor": null
}
```

- Remove from My List:

```bash
curl -X DELETE http://localhost:4001/api/my-list/m001 \
  -H "Authorization: Bearer <token>"
```

- Response: HTTP 204 No Content

## Deployment
- Provided Dockerfile builds and runs the service.
- CI workflow runs lint, typecheck, and tests on push/PR to `main`.

## Docker Compose
- Start MongoDB, Redis, and the API:

```bash
docker compose up -d --build
```

- API is available at http://localhost:4001/
- Containers:
  - API uses values from .env (MONGO_URI, REDIS_URL, PORT, JWT secrets)
  - MongoDB exposed on localhost:27017, Redis on localhost:6379

Compose uses the root .env file automatically to populate the API container environment.

### Seeding Data
- Run the seed container after services are healthy:

```bash
docker compose run --rm seed
```

### Makefile Shortcuts
- Build: make build
- Up: make up
- Seed: make seed
- Logs: make logs
- Down: make down
- Reset stack with fresh data: make reset
