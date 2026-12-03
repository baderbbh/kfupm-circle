# KFUPM Circle API Reference

Base URL: `http://localhost:5001/api` (the port comes from `PORT` in `backend/.env`).

All requests and responses use JSON. Every response has the format described in [README.md](./README.md#response-format): `success`, `message`, and `data` (plus `meta.total` for lists), or `success: false` with an `error.code`.

## Authentication

Sign in with `POST /api/auth/login` (or verify an email) to get a token, then send it on every protected request:

```
Authorization: Bearer <token>
```

Tokens expire after `JWT_EXPIRES_IN` (1 day by default). `POST /api/auth/logout` revokes the token straight away.

**Access** in the tables below:

| Access | Meaning |
|--------|---------|
| Public | No token needed |
| Signed in | Any active account |
| Student / Manager / Admin | Only that role |
| Club manager | The manager of that club, or an admin |

Common errors on protected routes: `401 UNAUTHORIZED` (no token, invalid or expired token, signed out), `403 ACCOUNT_SUSPENDED`, `403 FORBIDDEN` (wrong role or not the club's manager), `400 VALIDATION_ERROR` (invalid fields or ids).

## Endpoints

### Auth

| Method | Path | Access | Body | Success |
|--------|------|--------|------|---------|
| POST | `/auth/signup` | Public | `name`, `email` (@kfupm.edu.sa), `password` (8+ chars, a letter and a number) | 201 account and verification info |
| POST | `/auth/verify-email` | Public | `email`, `code` (6 digits) | 200 `token`, `user`, `hasProfile` |
| POST | `/auth/resend-code` | Public | `email` | 200 |
| POST | `/auth/login` | Public | `email`, `password` | 200 `token`, `user`, `hasProfile` |
| POST | `/auth/logout` | Signed in | | 200 |
| GET | `/auth/me` | Signed in | | 200 `user`, `profile` |

Errors: `409 CONFLICT` email already registered or already verified; `400 INVALID_CODE`; `400 CODE_EXPIRED`; `401 INVALID_CREDENTIALS`; `403 EMAIL_NOT_VERIFIED`; `403 ACCOUNT_SUSPENDED`.

There is no email service yet. The verification code is printed in the server console, and when `NODE_ENV` is not `production` it is also returned as `verification.devCode`.

### My profile

| Method | Path | Access | Body | Success |
|--------|------|--------|------|---------|
| GET | `/profile` | Student | | 200 profile, or 404 if not set up |
| POST | `/profile` | Student | `major` (required), `courses`, `interests`, `hobbies`, `preferredActivities` (lists of text), `bio` | 201, or 409 if it exists |
| PATCH | `/profile` | Student | Any of the fields above; fields not sent stay the same | 200 |

### Students

| Method | Path | Access | Query | Success |
|--------|------|--------|-------|---------|
| GET | `/students` | Signed in | `major`, `course`, `interest`, `search` (name) | 200 list without the signed-in user |
| GET | `/students/recommendations` | Student | | 200 list with `score` (shared major, courses, and interests) |
| GET | `/students/:id` | Signed in | | 200 student and profile, 404 if not found |

Students are returned as `{ id, name, role, profile }`. Emails are never shown to other users.

### Categories

| Method | Path | Access | Body / Query | Success |
|--------|------|--------|--------------|---------|
| GET | `/categories` | Public | `?type=major\|course\|interest` | 200 |
| POST | `/categories` | Admin | `type`, `name` | 201, 409 if it exists |
| PATCH | `/categories/:id` | Admin | `name` | 200, 404 |
| DELETE | `/categories/:id` | Admin | | 200, 404 |

### Clubs

| Method | Path | Access | Body / Query | Success |
|--------|------|--------|--------------|---------|
| GET | `/clubs` | Signed in | `?search=` (name, description, interests) | 200 approved clubs |
| POST | `/clubs` | Student | `name`, `description`, `contactEmail`, `interests` | 201 proposal with status `pending` |
| GET | `/clubs/:id` | Signed in | | 200; pending clubs only for admins, the proposer, and the manager |
| PATCH | `/clubs/:id` | Club manager | Any of `name`, `description`, `interests`, `contactEmail` | 200 |
| POST | `/clubs/:id/membership` | Student | | 201 request, 409 if already requested |
| GET | `/clubs/:id/members` | Signed in | | 200 approved members |
| GET | `/clubs/:id/requests` | Club manager | | 200 pending requests |
| PATCH | `/clubs/:id/requests/:requestId/approve` | Club manager | | 200, 404 if not pending |
| PATCH | `/clubs/:id/requests/:requestId/reject` | Club manager | | 200, 404 if not pending |
| GET | `/clubs/:id/announcements` | Signed in | | 200 newest first |
| POST | `/clubs/:id/announcements` | Club manager | `title`, `message` | 201 |

### Activities

| Method | Path | Access | Body | Success |
|--------|------|--------|------|---------|
| GET | `/activities` | Signed in | | 200 active activities, soonest first |
| POST | `/activities` | Manager of `clubId` | `clubId`, `title`, `description`, `dateTime` (future, ISO 8601), `location` | 201 |
| GET | `/activities/:id` | Signed in | | 200, 404 |
| PATCH | `/activities/:id` | Club manager | Any of `title`, `description`, `dateTime`, `location` | 200, 409 if not active |
| PATCH | `/activities/:id/cancel` | Club manager | | 200, 409 if not active |
| POST | `/activities/:id/interest` | Student | | 200 (safe to repeat) |
| GET | `/activities/:id/interested` | Signed in | | 200 interested students |
| GET | `/activities/:id/companions` | Student | | 200 interested students except you |

### Connections

| Method | Path | Access | Body | Success |
|--------|------|--------|------|---------|
| GET | `/connections` | Student | | 200 accepted connections |
| GET | `/connections/requests` | Student | | 200 incoming pending requests |
| POST | `/connections` | Student | `receiverId` | 201; 400 yourself; 404 unknown user; 409 exists |
| PATCH | `/connections/:id/accept` | Student (receiver) | | 200, 404 |
| PATCH | `/connections/:id/reject` | Student (receiver) | | 200, 404 |

Each connection includes `student` (the other person) and `direction` (`incoming` or `outgoing`).

### Messages

| Method | Path | Access | Body | Success |
|--------|------|--------|------|---------|
| GET | `/messages/:studentId` | Student | | 200 conversation, oldest first, with `fromMe` |
| POST | `/messages/:studentId` | Student | `content` (up to 2000 chars) | 201 |

Both return `403 FORBIDDEN` unless the two students are connected.

### Invitations

| Method | Path | Access | Body | Success |
|--------|------|--------|------|---------|
| GET | `/invitations` | Signed in | | 200 received invitations, newest first |
| POST | `/invitations` | Signed in | `receiverId`, `type` (`personal`, `club`, `event`, `companion`), `title`, `clubId` (club), `activityId` (event, companion), `dateTime`, `location` | 201; 403 club invitation from a non-manager; 409 duplicate |
| PATCH | `/invitations/:id/accept` | Receiver | | 200, 404 |
| PATCH | `/invitations/:id/decline` | Receiver | | 200, 404 |

### Reports and moderation

| Method | Path | Access | Body / Query | Success |
|--------|------|--------|--------------|---------|
| POST | `/reports` | Signed in | `targetType` (`user`, `club`, `activity`), `targetId`, `reason`, `details` | 201; 400 reporting yourself; 404 unknown target |
| GET | `/admin/reports` | Admin | | 200 |
| PATCH | `/admin/reports/:id/resolve` | Admin | `decisionNote` (optional) | 200, 404 if not pending |
| PATCH | `/admin/reports/:id/dismiss` | Admin | `decisionNote` (optional) | 200, 404 if not pending |
| GET | `/admin/users` | Admin | `?role=student\|manager\|admin&status=active\|suspended` | 200 |
| PATCH | `/admin/users/:id/status` | Admin | `status` (`active`, `suspended`) | 200; 400 for your own account |
| DELETE | `/admin/users/:id` | Admin | | 200; 400 for your own account; 404 |
| GET | `/admin/clubs/pending` | Admin | | 200 proposals waiting for review |
| PATCH | `/admin/clubs/:id/approve` | Admin | | 200; 409 already reviewed |
| PATCH | `/admin/clubs/:id/reject` | Admin | | 200; 409 already reviewed |

## Examples

The examples use cURL. Replace `$TOKEN` with the token from login, and ids with real ones.

### Sign up

```bash
curl -X POST http://localhost:5001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Saad Alshahrani","email":"s202535350@kfupm.edu.sa","password":"Circle2026"}'
```

`201 Created`

```json
{
  "success": true,
  "message": "Account created. Enter the verification code sent to your email",
  "data": {
    "user": {
      "id": "6b119350bdf2120096c36681",
      "name": "Saad Alshahrani",
      "email": "s202535350@kfupm.edu.sa",
      "role": "student",
      "isVerified": false,
      "accountStatus": "active",
      "createdAt": "2026-12-03T16:05:36.524Z"
    },
    "verification": { "expiresAt": "2026-12-03T16:20:36.525Z", "devCode": "325993" }
  }
}
```

### Verify the email

```bash
curl -X POST http://localhost:5001/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"email":"s202535350@kfupm.edu.sa","code":"325993"}'
```

`200 OK`

```json
{
  "success": true,
  "message": "Email verified",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": "6b119350bdf2120096c36681", "name": "Saad Alshahrani", "isVerified": true, "...": "..." },
    "hasProfile": false
  }
}
```

### Sign in

```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"s202535350@kfupm.edu.sa","password":"Circle2026"}'
```

`200 OK` returns the same shape as verification. With a wrong password, `401 Unauthorized`:

```json
{
  "success": false,
  "message": "The email or password is not correct",
  "error": { "code": "INVALID_CREDENTIALS" }
}
```

### Set up the profile

```bash
curl -X POST http://localhost:5001/api/profile \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"major":"Computer Science","courses":["SWE 363","ICS 343"],"interests":["AI","Chess"],"bio":"Third year CS student"}'
```

`201 Created`

```json
{
  "success": true,
  "message": "Profile created",
  "data": {
    "major": "Computer Science",
    "courses": ["SWE 363", "ICS 343"],
    "interests": ["AI", "Chess"],
    "hobbies": [],
    "preferredActivities": [],
    "bio": "Third year CS student",
    "updatedAt": "2026-12-03T16:05:36.802Z"
  }
}
```

### Find students in a course

```bash
curl "http://localhost:5001/api/students?course=SWE%20363" -H "Authorization: Bearer $TOKEN"
```

`200 OK`

```json
{
  "success": true,
  "message": "OK",
  "data": [
    {
      "id": "6b11932f2052b4a4e4969666",
      "name": "Omar Khalid",
      "role": "student",
      "profile": { "major": "Computer Science", "courses": ["SWE 363"], "interests": ["AI"], "...": "..." }
    }
  ],
  "meta": { "total": 1 }
}
```

### List clubs

```bash
curl "http://localhost:5001/api/clubs?search=ai" -H "Authorization: Bearer $TOKEN"
```

`200 OK`

```json
{
  "success": true,
  "message": "OK",
  "data": [
    {
      "id": "6b11934ebdf2120096c3667f",
      "name": "AI Club",
      "description": "Machine learning projects",
      "interests": ["AI"],
      "contactEmail": "ai@kfupm.edu.sa",
      "managerId": "6b11934ebdf2120096c3667e",
      "status": "approved",
      "createdBy": "6b11934ebdf2120096c3667e",
      "createdAt": "2026-12-03T16:05:34.910Z",
      "updatedAt": "2026-12-03T16:05:34.910Z"
    }
  ],
  "meta": { "total": 1 }
}
```

### Propose a club with invalid fields

```bash
curl -X POST http://localhost:5001/api/clubs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"AB","contactEmail":"x"}'
```

`400 Bad Request`

```json
{
  "success": false,
  "message": "Some fields are invalid",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "name", "location": "body", "message": "name must be between 3 and 80 characters" },
      { "field": "description", "location": "body", "message": "description is required" },
      { "field": "contactEmail", "location": "body", "message": "contactEmail must be a valid email" }
    ]
  }
}
```

### Create an activity (club manager)

```bash
curl -X POST http://localhost:5001/api/activities \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"clubId":"6b11934ebdf2120096c3667f","title":"Hackathon","description":"A weekend of building","dateTime":"2026-12-20T18:00:00+03:00","location":"Building 22"}'
```

`201 Created` returns the activity with `status: "active"`.

### Send a connection request and a message

```bash
curl -X POST http://localhost:5001/api/connections \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"receiverId":"6b11932f2052b4a4e4969666"}'

curl -X POST http://localhost:5001/api/messages/6b11932f2052b4a4e4969666 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Study session tonight?"}'
```

The message returns `403 FORBIDDEN` until the other student accepts the request with `PATCH /api/connections/:id/accept`.

### Report a student

```bash
curl -X POST http://localhost:5001/api/reports \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"targetType":"user","targetId":"6b11932f2052b4a4e4969666","reason":"Spam messages"}'
```

`201 Created`

```json
{
  "success": true,
  "message": "Report submitted. Only admins can see it",
  "data": { "id": "6b1193302052b4a4e4969675", "status": "pending", "createdAt": "2026-12-03T16:05:37.100Z" }
}
```

### Missing token or wrong role

```bash
curl http://localhost:5001/api/auth/me
curl http://localhost:5001/api/admin/reports -H "Authorization: Bearer $STUDENT_TOKEN"
```

```json
{ "success": false, "message": "Please sign in to continue", "error": { "code": "UNAUTHORIZED" } }
{ "success": false, "message": "Only admin accounts can do this", "error": { "code": "FORBIDDEN" } }
```
