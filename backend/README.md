# KFUPM Circle Back End

Node.js and Express.js server for KFUPM Circle (Phase 5).

The full list of endpoints, with request and response examples, is in [API.md](./API.md).

## Running the Server

1. Open the back-end folder:

   ```bash
   cd kfupm-circle/backend
   ```

2. Install the dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and fill in the values. `.env` is ignored by Git, so never commit it.

4. Start the server:

   ```bash
   npm run dev
   ```

   `npm run dev` restarts the server when a file changes. Use `npm start` to run it without watching.

5. Check that it is running by opening `http://localhost:5001/api/health`.

## Environment Variables

All settings live in `backend/.env` (copy `.env.example`). Never commit `.env`.

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `5001` | Port the API listens on |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Front-end URL allowed by CORS; separate several with commas |
| `MONGODB_URI` | Yes | | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes in production | Development-only value | Secret used to sign sign-in tokens; use a long random value |
| `JWT_EXPIRES_IN` | No | `1d` | How long a sign-in token stays valid, e.g. `12h` |
| `VERIFICATION_CODE_MINUTES` | No | `15` | How long an email verification code stays valid |

Generate a `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Scripts

Run these from the `backend` folder.

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the server and restart it when a file changes |
| `npm start` | Start the server |
| `npm test` | Run the automated API tests (no database needed, Node.js 22.3 or later) |
| `npm run smoke` | Check every endpoint against the running server and the real database |
| `npm run set-password -- <email> <password>` | Give an account a password and make it active and verified, e.g. the seeded manager and admin |

## Authentication

1. `POST /api/auth/signup` creates a student account and a six-digit verification code. There is no email service yet, so the code is printed in the server console, and outside production it is also returned in the response as `verification.devCode`.
2. `POST /api/auth/verify-email` checks the code and returns a sign-in token.
3. `POST /api/auth/login` returns a token for verified, active accounts.
4. Send the token on every protected request: `Authorization: Bearer <token>`.
5. `POST /api/auth/logout` revokes the token.

Passwords are stored as bcrypt hashes, and verification codes as SHA-256 hashes. Every protected request reloads the account, so suspended or deleted accounts lose access right away.

Roles: `student`, `manager`, and `admin`. Club manager routes check that the signed-in manager manages that club; admins can manage every club.

## Testing

### Automated tests

```bash
npm test
```

`tests/api.test.js` sends real HTTP requests to every route and checks validation, sign-in, roles, club ownership, and status codes. The service functions are replaced with the in-memory version in `tests/fakeDb.js`, which follows the real services and uses the real Mongoose models for validation, so no database is needed.

### Against the real database

1. Seed the database, then give the seeded manager and admin a password:

   ```bash
   node src/seeds/seed.js
   npm run set-password -- clubmanager@kfupm.edu.sa Manager123
   npm run set-password -- admin-demo@example.com Admin1234
   ```

2. Start the server with `npm run dev` (not in production mode).
3. In another terminal, run the smoke test. The manager and admin settings are optional; with the admin settings, the test also deletes the two test students it created.

   macOS / Linux:

   ```bash
   MANAGER_EMAIL=clubmanager@kfupm.edu.sa MANAGER_PASSWORD=Manager123 \
   ADMIN_EMAIL=admin-demo@example.com ADMIN_PASSWORD=Admin1234 npm run smoke
   ```

   Windows PowerShell:

   ```powershell
   $env:MANAGER_EMAIL="clubmanager@kfupm.edu.sa"; $env:MANAGER_PASSWORD="Manager123"
   $env:ADMIN_EMAIL="admin-demo@example.com"; $env:ADMIN_PASSWORD="Admin1234"
   npm run smoke
   ```

The cURL examples in [API.md](./API.md) can also be pasted into Postman with Import > Raw text.

## Response Format

Every endpoint replies with the same JSON shape.

Success:

```json
{
  "success": true,
  "message": "KFUPM Circle API is running",
  "data": { "status": "ok", "time": "2026-12-03T00:00:00.000Z" }
}
```

List endpoints also return `meta`, for example `{ "total": 57 }`.

Error:

```json
{
  "success": false,
  "message": "Some fields are invalid",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "email", "location": "body", "message": "email must be a KFUPM email (@kfupm.edu.sa)" }
    ]
  }
}
```

| Code | Status | When |
|------|--------|------|
| `BAD_REQUEST` | 400 | Invalid JSON, or a value of the wrong type |
| `VALIDATION_ERROR` | 400 | One or more fields failed validation |
| `UNAUTHORIZED` | 401 | The user is not signed in |
| `FORBIDDEN` | 403 | The user is signed in but not allowed |
| `NOT_FOUND` | 404 | Unknown route or missing resource |
| `CONFLICT` | 409 | Duplicate value, such as an email that is already registered |
| `PAYLOAD_TOO_LARGE` | 413 | Request body over 1 MB |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

## Folder Structure

```
backend/
├── API.md            Endpoint reference with examples
├── src/
│   ├── config/       Environment and database configuration
│   ├── controllers/  Request handlers that call the services and send responses
│   ├── middleware/   Shared Express middleware (sign-in, roles, club ownership, validation, errors)
│   ├── models/       Mongoose models
│   ├── routes/       Express routers, one file per resource
│   ├── scripts/      Maintenance scripts (set-password)
│   ├── seeds/        Sample data
│   ├── services/     Business logic and database operations
│   ├── utils/        Small shared helpers (responses, errors, passwords, tokens)
│   └── validators/   Request validation rules
└── tests/            Automated API tests and the smoke test
```

A request moves through the layers in this order:

```
route -> validation -> controller -> service -> model
```
