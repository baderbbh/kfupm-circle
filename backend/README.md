# KFUPM Circle Back End

Node.js and Express.js server for KFUPM Circle (Phase 5).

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

5. Check that it is running by opening `http://localhost:5000/api/health`.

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

List endpoints also return `meta`, for example `{ "page": 1, "limit": 20, "total": 57 }`.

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
└── src/
    ├── config/       Environment and app configuration
    ├── controllers/  Request handlers that call the services and send responses
    ├── middleware/   Shared Express middleware (auth, validation, errors)
    ├── models/       Mongoose models
    ├── routes/       Express routers, one file per resource
    ├── services/     Business logic and database operations
    ├── utils/        Small shared helpers
    └── validators/   Request validation rules
```

A request moves through the layers in this order:

```
route -> validation -> controller -> service -> model
```
