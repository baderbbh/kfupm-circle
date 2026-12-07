# KFUPM Circle Back End

Node.js and Express.js server for KFUPM Circle (Phase 5).

The endpoints and response format follow the team's planning document (Tasks 2 to 5). The full list, with request and response examples, is in [API.md](./API.md).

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
| `PASSWORD_RESET_MINUTES` | No | `30` | How long a password reset link stays valid |
| `BREVO_API_KEY` | No | | Brevo API key. Optional: the deployed server uses the settings saved with `npm run set-gmail` instead |
| `SMTP_HOST` | No | | SMTP server, e.g. `smtp.gmail.com`. Not usable on Render's free plan, which blocks SMTP ports |
| `SMTP_PORT` | No | `587` | `587` (STARTTLS) or `465` (TLS) |
| `SMTP_USER` | No | | SMTP login |
| `SMTP_PASS` | No | | SMTP password or app password |
| `MAIL_FROM` | No | Saved sender or `SMTP_USER` | Sender shown in emails, e.g. `KFUPM Circle <your.address@gmail.com>` |
| `FRONTEND_URL` | No | First `CLIENT_ORIGIN` | Front-end address for reset links when the request does not come from an allowed `CLIENT_ORIGIN` |

Generate a `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Sending emails

Verification codes and password reset links are sent over HTTPS, because Render's free plan blocks SMTP ports. The settings are saved in the database, so the deployed server needs no extra environment variables.

Recommended: Gmail through Google Apps Script. Emails come from the project's Gmail account (kfupmcircle@gmail.com), which university mail accepts. Brevo also works, but its shared sender address is dropped by the KFUPM mail filter. Gmail allows about 100 emails a day.

One-time setup, signed in as the project's Gmail account:

1. Open script.google.com, create a project, and paste `backend/apps-script/Code.gs`.
2. Replace `CHANGE_ME` with a long random secret.
3. Deploy, New deployment, Web app. Execute as: Me. Who has access: Anyone. Allow the permissions Google asks for and copy the web app URL.
4. From `backend/` (with `MONGODB_URI` in `.env`), run `npm run set-gmail -- <web-app-url> <secret> <your-kfupm-email>`. It checks the script, sends a test email to your KFUPM address, and saves the settings. The server picks them up within a minute.

Brevo instead: verify a sender in Brevo, create an API key, and run `npm run set-email -- <api-key> <sender-email>`.

The server checks the settings in this order: `BREVO_API_KEY`, then `SMTP_HOST`, then the saved settings. With none of them, development prints the code or link in the console, and production tells the student the email could not be sent. Reset links open the site the request came from (if it is in `CLIENT_ORIGIN`), otherwise `FRONTEND_URL`.

## Scripts

Run these from the `backend` folder.

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the server and restart it when a file changes |
| `npm start` | Start the server |
| `npm test` | Run the automated API tests (no database needed, Node.js 22.3 or later) |
| `npm run smoke` | Check every endpoint against the running server and the real database |
| `npm run set-gmail -- <web-app-url> <secret> [test-email]` | Save the Gmail (Apps Script) email settings in the database (see Sending emails) |
| `npm run set-email -- <brevo-api-key> <sender-email>` | Save Brevo email settings in the database instead |
| `npm run create-account -- <admin\|manager> <email> <password> "<name>" ["<club name>"]` | Create an admin or club manager account that can sign in right away, or upgrade an existing account; a manager can be put in charge of an existing club |
| `npm run set-password -- <email> <password>` | Give an account a password and make it active and verified, e.g. the seeded manager and admin |

## Authentication

1. `POST /api/auth/signup` creates a student account and emails a six-digit verification code. Outside production the code is also returned in the response as `verification.devCode`.
2. `POST /api/auth/verify` checks the code and returns a sign-in token.
3. `POST /api/auth/login` returns a token for verified, active accounts.
4. Send the token on every protected request: `Authorization: Bearer <token>`.
5. `POST /api/auth/logout` revokes the token.
6. `POST /api/auth/forgot-password` emails a password reset link (`<site>/?email=...&token=...`; the token is also in the response outside production), and `POST /api/auth/reset-password` sets the new password with it.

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

Every endpoint uses the format agreed in the planning document (Task 3):

```json
{ "success": true, "message": "Profile updated successfully", "data": {} }
{ "success": true, "data": [] }
{ "success": false, "message": "Profile not found" }
{ "success": false, "message": "Invalid input", "errors": { "email": "email must be a KFUPM email (@kfupm.edu.sa)" } }
```

| Code | Use |
|------|-----|
| 200 | Successful GET or update |
| 201 | Created successfully |
| 400 | Invalid data |
| 401 | Not signed in |
| 403 | Signed in but not allowed |
| 404 | Not found |
| 409 | Duplicate or conflict |
| 500 | Unexpected server error |

## Folder Structure

```
backend/
├── API.md            Endpoint reference with examples
├── apps-script/      Google Apps Script that sends emails from the project's Gmail
├── src/
│   ├── config/       Environment and database configuration
│   ├── controllers/  Request handlers that call the services and send responses
│   ├── middleware/   Shared Express middleware (sign-in, roles, club ownership, validation, errors)
│   ├── models/       Mongoose models
│   ├── routes/       Express routers, one file per resource
│   ├── scripts/      Maintenance scripts (create-account, set-password, set-gmail, set-email)
│   ├── seeds/        Sample data
│   ├── services/     Business logic and database operations
│   ├── utils/        Small shared helpers (responses, errors, passwords, tokens, mailer)
│   └── validators/   Request validation rules
└── tests/            Automated API tests and the smoke test
```

A request moves through the layers in this order:

```
route -> validation -> controller -> service -> model
```
