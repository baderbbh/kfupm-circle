# KFUPM Circle API Reference

Base URL: `http://localhost:5001/api` (the port comes from `PORT` in `backend/.env`).

The endpoints and the response format follow the team's planning document (Tasks 2 and 3). All requests and responses use JSON.

## Response Format

Success:

```json
{ "success": true, "message": "Profile updated successfully", "data": {} }
```

Success with a list (no message):

```json
{ "success": true, "data": [] }
```

Error:

```json
{ "success": false, "message": "Profile not found" }
```

Validation error (one message per invalid field):

```json
{
  "success": false,
  "message": "Invalid input",
  "errors": { "email": "email must be a KFUPM email (@kfupm.edu.sa)" }
}
```

| Code | Use |
|------|-----|
| 200 | Successful GET or update |
| 201 | Created successfully |
| 400 | Invalid data |
| 401 | Not signed in, or the token is invalid, expired, or signed out |
| 403 | Signed in but not allowed (wrong role, not the club's manager, suspended or unverified account) |
| 404 | Not found |
| 409 | Duplicate or conflict |
| 500 | Unexpected server error |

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
| Student / Admin | Only that role |
| Club manager | The manager of that club, or an admin |

## Endpoints

### Authentication

| Method | Endpoint | Access | Body | Success |
|--------|----------|--------|------|---------|
| POST | `/api/auth/signup` | Public | `name`, `email` (@kfupm.edu.sa), `password` (8+ chars, a letter and a number) | 201 account and verification info |
| POST | `/api/auth/verify` | Public | `email`, `code` (6 digits) | 200 `token`, `user`, `hasProfile` |
| POST | `/api/auth/resend-code` | Public | `email` | 200 |
| POST | `/api/auth/login` | Public | `email`, `password` | 200 `token`, `user`, `hasProfile` |
| POST | `/api/auth/logout` | Signed in | | 200 |
| GET | `/api/auth/me` | Signed in | | 200 `user`, `profile` |
| POST | `/api/auth/forgot-password` | Public | `email` | 200 (same reply whether or not the email exists) |
| POST | `/api/auth/reset-password` | Public | `email`, `token` (from the reset link), `password` | 200 |

Errors: 409 email already registered or already verified; 400 wrong or expired code or reset link; 401 wrong email or password; 403 unverified or suspended account.

Verification codes and password reset links are emailed to the student (see Sending emails in the README). When `NODE_ENV` is not `production` they are also returned in the response as `verification.devCode` and `devToken`, so the front end and Postman work without an inbox. A reset link stays valid for `PASSWORD_RESET_MINUTES` (30 by default) and works once. The emailed link opens the site the request came from (when it is in `CLIENT_ORIGIN`, otherwise `FRONTEND_URL`) as `/?email=...&token=...`.

If the email cannot be sent: signup still returns 201 with a message to use Resend code, and `resend-code` and `forgot-password` return 500 "We could not send the email right now. Please try again in a few minutes".

### Profiles / Students

| Method | Endpoint | Access | Body / Query | Success |
|--------|----------|--------|--------------|---------|
| GET | `/api/profile` | Student | | 200 profile, or 404 if not set up |
| PUT | `/api/profile` | Student | `major`, `courses`, `interests`, `hobbies`, `preferredActivities` (lists of text), `bio` | 201 the first time (`major` required), then 200; fields not sent stay the same |
| GET | `/api/students` | Signed in | `major`, `course`, `interest`, `search` (name) | 200 list without the signed-in user |
| GET | `/api/students/:id` | Signed in | | 200 student and profile, 404 |
| GET | `/api/students/recommendations` | Student | | 200 list with `score` (shared major, courses, and interests) |

Students are returned as `{ id, name, role, profile }`. Emails are never shown to other students.

### Connections

| Method | Endpoint | Access | Success |
|--------|----------|--------|---------|
| POST | `/api/connections/:studentId` | Student | 201; 400 yourself; 404 unknown student; 409 already exists |
| GET | `/api/connections` | Student | 200 accepted connections |
| GET | `/api/connections/requests` | Student | 200 incoming pending requests |
| PATCH | `/api/connections/:id/accept` | Student (receiver) | 200, 404 |
| PATCH | `/api/connections/:id/reject` | Student (receiver) | 200, 404 |

Each connection includes `student` (the other person) and `direction` (`incoming` or `outgoing`).

### Messages

| Method | Endpoint | Access | Body | Success |
|--------|----------|--------|------|---------|
| GET | `/api/messages/:studentId` | Student | | 200 conversation, oldest first, with `fromMe` |
| POST | `/api/messages/:studentId` | Student | `content` (up to 2000 chars) | 201 |

Both return 403 unless the two students are connected.

### Clubs

| Method | Endpoint | Access | Body / Query | Success |
|--------|----------|--------|--------------|---------|
| GET | `/api/clubs` | Signed in | `?search=` (name, description, interests) | 200 approved clubs |
| GET | `/api/clubs/:id` | Signed in | | 200; pending clubs only for admins, the proposer, and the manager |
| POST | `/api/clubs/proposals` | Student | `name`, `description`, `contactEmail`, `interests` | 201 proposal with status `pending` |
| PUT | `/api/clubs/:id` | Club manager | Any of `name`, `description`, `interests`, `contactEmail` | 200 |

### Memberships

| Method | Endpoint | Access | Success |
|--------|----------|--------|---------|
| POST | `/api/clubs/:id/membership` | Student | 201 request, 409 if already requested |
| GET | `/api/clubs/:id/membership-requests` | Club manager | 200 pending requests |
| PATCH | `/api/clubs/:clubId/membership-requests/:requestId/approve` | Club manager | 200, 404 if not pending |
| PATCH | `/api/clubs/:clubId/membership-requests/:requestId/reject` | Club manager | 200, 404 if not pending |
| GET | `/api/clubs/:id/members` | Signed in | 200 approved members |

### Announcements

| Method | Endpoint | Access | Body | Success |
|--------|----------|--------|------|---------|
| GET | `/api/clubs/:id/announcements` | Signed in | | 200 newest first |
| POST | `/api/clubs/:id/announcements` | Club manager | `title`, `message` | 201 |

### Activities

| Method | Endpoint | Access | Body | Success |
|--------|----------|--------|------|---------|
| GET | `/api/activities` | Signed in | | 200 active activities, soonest first |
| GET | `/api/activities/:id` | Signed in | | 200, 404 |
| POST | `/api/clubs/:clubId/activities` | Club manager | `title`, `description`, `dateTime` (future, ISO 8601), `location` | 201 |
| PUT | `/api/activities/:id` | Club manager | Any of `title`, `description`, `dateTime`, `location` | 200, 409 if not active |
| PATCH | `/api/activities/:id/cancel` | Club manager | | 200, 409 if not active |
| POST | `/api/activities/:id/interest` | Student | | 200 (safe to repeat) |
| GET | `/api/activities/:id/interested` | Signed in | | 200 students who marked interest, including the signed-in user (to check whether they already did), 404 |

`GET /api/activities/:id/interested` is not in the planning document; it was added for the front end. Each student has the same shape as `GET /api/students`: `{ id, name, role, profile }`.

### Companion Matching

| Method | Endpoint | Access | Body | Success |
|--------|----------|--------|------|---------|
| GET | `/api/activities/:id/companions` | Student | | 200 other students interested in the activity |
| POST | `/api/activities/:id/companions/:studentId/invite` | Student | `title` (optional, default "Join me at ...") | 201 companion invitation; 400 if you have not marked interest; 404 if the student is not going; 409 duplicate |

### Invitations

| Method | Endpoint | Access | Body | Success |
|--------|----------|--------|------|---------|
| GET | `/api/invitations` | Signed in | | 200 received invitations, newest first |
| POST | `/api/invitations` | Signed in | `receiverId`, `type` (`personal`, `club`, `event`, `companion`), `title`, `clubId` (club), `activityId` (event, companion), `dateTime`, `location` | 201; 403 club invitation from a non-manager; 409 duplicate |
| PATCH | `/api/invitations/:id/accept` | Receiver | | 200, 404 |
| PATCH | `/api/invitations/:id/decline` | Receiver | | 200, 404 |

### Reports

| Method | Endpoint | Access | Body | Success |
|--------|----------|--------|------|---------|
| POST | `/api/reports` | Signed in | `targetType` (`user`, `club`, `activity`), `targetId`, `reason`, `details` | 201; 400 reporting yourself; 404 unknown target |
| GET | `/api/admin/reports` | Admin | | 200 |
| PATCH | `/api/admin/reports/:id/resolve` | Admin | `decisionNote` (optional) | 200, 404 if not pending |
| PATCH | `/api/admin/reports/:id/dismiss` | Admin | `decisionNote` (optional) | 200, 404 if not pending |

### Admin: Students

| Method | Endpoint | Body / Query | Success |
|--------|----------|--------------|---------|
| GET | `/api/admin/students` | `?status=active\|suspended` | 200 |
| PUT | `/api/admin/students/:id` | Any of `name`, `accountStatus` (`active`, `suspended`) | 200, 404 if not a student |
| DELETE | `/api/admin/students/:id` | | 200, 404 if not a student |

### Admin: Club Proposals

| Method | Endpoint | Success |
|--------|----------|---------|
| GET | `/api/admin/club-proposals` | 200 proposals waiting for review |
| PATCH | `/api/admin/club-proposals/:id/approve` | 200; 404; 409 already reviewed |
| PATCH | `/api/admin/club-proposals/:id/reject` | 200; 404; 409 already reviewed |

### Admin: Categories

| Method | Endpoint | Access | Body / Query | Success |
|--------|----------|--------|--------------|---------|
| GET | `/api/categories` | Public | `?type=major\|course\|interest` | 200 |
| POST | `/api/admin/categories` | Admin | `type`, `name` | 201, 409 if it exists |
| PUT | `/api/admin/categories/:id` | Admin | `name` | 200, 404 |
| DELETE | `/api/admin/categories/:id` | Admin | | 200, 404 |

### Admin: Activities

| Method | Endpoint | Body | Success |
|--------|----------|------|---------|
| GET | `/api/admin/activities` | | 200 active and cancelled activities |
| PUT | `/api/admin/activities/:id` | Any of `title`, `description`, `dateTime`, `location` | 200, 409 if not active |
| DELETE | `/api/admin/activities/:id` | | 200; the activity gets status `removed` and disappears from student views |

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
      "id": "6b143fd5586361c9077929ed",
      "name": "Saad Alshahrani",
      "email": "s202535350@kfupm.edu.sa",
      "role": "student",
      "isVerified": false,
      "accountStatus": "active",
      "createdAt": "2026-12-05T16:46:13.572Z"
    },
    "verification": { "expiresAt": "2026-12-05T17:01:13.572Z", "devCode": "061533" }
  }
}
```

With invalid fields, `400 Bad Request`:

```json
{
  "success": false,
  "message": "Invalid input",
  "errors": {
    "name": "name must be between 2 and 80 characters",
    "email": "email must be a KFUPM email (@kfupm.edu.sa)",
    "password": "password must be between 8 and 100 characters"
  }
}
```

### Verify the email

```bash
curl -X POST http://localhost:5001/api/auth/verify \
  -H "Content-Type: application/json" \
  -d '{"email":"s202535350@kfupm.edu.sa","code":"061533"}'
```

`200 OK`

```json
{
  "success": true,
  "message": "Email verified",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": "6b143fd5586361c9077929ed", "name": "Saad Alshahrani", "isVerified": true, "...": "..." },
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
{ "success": false, "message": "The email or password is not correct" }
```

### Reset a password

```bash
curl -X POST http://localhost:5001/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"s202535350@kfupm.edu.sa"}'
```

```json
{
  "success": true,
  "message": "If an account exists for this email, a password reset link has been sent",
  "data": { "expiresAt": "2026-12-05T17:16:13.679Z", "devToken": "9e91376179f382cb...28cefb8" }
}
```

```bash
curl -X POST http://localhost:5001/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"email":"s202535350@kfupm.edu.sa","token":"<devToken>","password":"NewPass123"}'
```

### Set up the profile

```bash
curl -X PUT http://localhost:5001/api/profile \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"major":"Computer Science","courses":["SWE 363","ICS 343"],"interests":["AI","Chess"]}'
```

`201 Created` the first time, `200 OK` after that:

```json
{
  "success": true,
  "message": "Profile created successfully",
  "data": {
    "major": "Computer Science",
    "courses": ["SWE 363", "ICS 343"],
    "interests": ["AI", "Chess"],
    "hobbies": [],
    "preferredActivities": [],
    "updatedAt": "2026-12-05T16:46:13.676Z"
  }
}
```

### Find students in a course

```bash
curl "http://localhost:5001/api/students?course=SWE%20363" -H "Authorization: Bearer $TOKEN"
```

```json
{
  "success": true,
  "data": [
    {
      "id": "6b11932f2052b4a4e4969666",
      "name": "Omar Khalid",
      "role": "student",
      "profile": { "major": "Computer Science", "courses": ["SWE 363"], "interests": ["AI"], "...": "..." }
    }
  ]
}
```

### Connect and message

```bash
curl -X POST http://localhost:5001/api/connections/6b11932f2052b4a4e4969666 \
  -H "Authorization: Bearer $TOKEN"

curl -X POST http://localhost:5001/api/messages/6b11932f2052b4a4e4969666 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Study session tonight?"}'
```

The message returns `403` until the other student accepts with `PATCH /api/connections/:id/accept`.

### Create an activity (club manager)

```bash
curl -X POST http://localhost:5001/api/clubs/6b11934ebdf2120096c3667f/activities \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Hackathon","description":"A weekend of building","dateTime":"2026-12-20T18:00:00+03:00","location":"Building 22"}'
```

`201 Created` returns the activity with `status: "active"`.

### Invite a companion

```bash
curl -X POST http://localhost:5001/api/activities/6b10b40beee76a2b2e413b2e/companions/6b11932f2052b4a4e4969666/invite \
  -H "Authorization: Bearer $TOKEN"
```

`201 Created` returns a `companion` invitation titled "Join me at Hackathon" with the activity's date and location.

### Missing item, token, or permission

```json
{ "success": false, "message": "Student not found" }
{ "success": false, "message": "Please sign in to continue" }
{ "success": false, "message": "Only admin accounts can do this" }
```
