# KFUPM Circle
**SWE363 · Section 01 · Team 7**

KFUPM Circle is a campus social platform for KFUPM students. It helps students discover classmates who share their courses and interests, connect with other students, join clubs, communicate with their connections, and find companions for campus activities.

## Phase 5: Full-Stack Integration

Phase 5 connects the React front end from Phase 4 to the Node.js, Express, and MongoDB backend.

The application uses real API requests and database data instead of the temporary front-end mock data used during Phase 4.

## Figma Prototype

[View our Figma prototype](https://swe363-sec1-team7.figma.site)

## Main Features

- Account registration and sign-in
- Email verification
- Password recovery and reset
- Student profile setup and editing
- Student discovery and filtering
- Student recommendations
- Connection requests
- Private messaging between accepted connections
- Clubs and community proposals
- Club membership requests
- Club announcements
- Campus activities
- Activity interest and companion discovery
- Personal, club, event, and companion invitations
- Club manager workspace
- Administrative student management
- Club proposal approval and rejection
- Category management
- Administrative activity management
- Reports and moderation

## Team Members

- Bader Albarjas
- Raghid Muri
- Saad Alshahrani

## Built With

### Front End

- React
- JavaScript
- CSS
- Vite
- ESLint

### Back End

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Tokens
- bcrypt

## Project Structure

```text
kfupm-circle/
├── backend/
├── frontend/
├── docs/
├── AI_USAGE.md
└── README.md
```

The `frontend` folder contains the React application.

The `backend` folder contains the Express API, authentication, database models, controllers, services, validation, and API routes.

## Getting Started

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- Git

The backend also requires access to a MongoDB database.

### 1. Clone the Repository

```bash
git clone https://github.com/baderbbh/kfupm-circle.git
cd kfupm-circle
```

### 2. Configure the Backend

Open the backend folder:

```bash
cd backend
```

Install the backend dependencies:

```bash
npm install
```

Create the backend environment file using the provided `.env.example` as a reference.

The backend environment includes values such as:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Do not commit real database passwords or JWT secrets to GitHub.

Start the backend using the development command documented in [backend/README.md](backend/README.md).

With the port configured above, the local API is available at:

```text
http://localhost:5000/api
```

### 3. Configure the Front End

Open another terminal in the frontend folder.

```bash
cd kfupm-circle/frontend
```

Install the frontend dependencies:

```bash
npm install
```

The front end uses this API address by default:

```text
http://localhost:5000/api
```

If the backend is running on a different port or address, create a `.env` file inside the `frontend` folder.

For example, if the backend runs on port 5001:

```env
VITE_API_URL=http://localhost:5001/api
```

Change this value when using a deployed backend.

### 4. Start the Front End

Run:

```bash
npm run dev
```

Vite will display the local URL in the terminal.

The default development address is usually:

```text
http://localhost:5173
```

The backend and frontend should both be running while testing the complete application.

## Available Frontend Commands

Run these commands from the `frontend` folder:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server. |
| `npm run build` | Create the production frontend build. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Check the frontend code with ESLint. |

## Using the Application

### Student

A student can:

1. Create an account using a KFUPM email.
2. Verify the account.
3. Sign in or request a password reset.
4. Complete and edit a student profile.
5. Add a major, courses, interests, hobbies, and preferred activities.
6. Discover and filter other students.
7. View recommended students.
8. Send and respond to connection requests.
9. Message accepted connections.
10. Browse clubs.
11. Request club membership.
12. View club announcements.
13. Propose a new community.
14. Browse activities.
15. Mark interest in an activity.
16. Find interested companions.
17. Invite companions to activities.
18. Send and respond to invitations.
19. Report students, clubs, or activities when needed.

### Club Manager

A club manager can:

1. Open the assigned club workspace.
2. Update permitted club information.
3. Review membership requests.
4. Approve or reject membership requests.
5. View club members.
6. Publish announcements.
7. Create activities.
8. Edit activities.
9. Cancel activities.
10. Send invitations.

### Administrator

An administrator can:

1. View student accounts.
2. Suspend or reactivate student accounts.
3. Delete student accounts.
4. Review pending club proposals.
5. Approve or reject club proposals.
6. Manage profile and discovery categories.
7. View platform activities.
8. Edit active activities.
9. Remove activities from the platform.
10. Review submitted reports.
11. Resolve or dismiss reports with a decision note.

## Authentication

Authentication uses JSON Web Tokens.

After login or email verification, the frontend stores the authentication token and sends it with protected API requests.

Protected requests use:

```text
Authorization: Bearer <token>
```

The application restores the signed-in session when the page is refreshed while a valid token is available.

## Email Verification

Students must verify their university email before signing in.

During local development, the backend may return a development verification code, which can be displayed in the verification interface.

Actual email delivery is not currently configured.

## Password Recovery

The application supports password recovery through the following API endpoints:

```text
POST /api/auth/forgot-password
POST /api/auth/reset-password
```

Users can request a password reset from the login page and set a new password using a valid reset token.

During development, the backend may return a reset token that allows the password recovery flow to be tested without an email service.

Real password reset email delivery requires an email service to be configured.

## API Integration

The frontend communicates with the backend through service files inside:

```text
frontend/src/services/
```

These services cover:

- Authentication
- Profiles
- Students
- Categories
- Connections
- Messages
- Clubs
- Activities
- Invitations
- Reports
- Administration

This keeps API logic separate from the React page components.

The backend API reference is available in [backend/API.md](backend/API.md).

## Error and Loading Handling

Integrated pages include states for:

- Loading data
- Successful operations
- API errors
- Input validation
- Empty results
- Disabled actions while requests are being processed

The frontend handles the backend response format, including validation errors returned for individual fields in supported forms.

## Phase 4 Mock Data

The temporary mock student data and simulated actions used during Phase 4 were removed during Phase 5.

The main application uses backend API responses and MongoDB data.

## Testing

The frontend can be checked using:

```bash
npm run lint
npm run build
```

The production build completes successfully, and ESLint reports no errors. Some React Hook warnings remain.

Manual integration testing covers the following areas:

- Registration and verification
- Login and logout
- Password recovery
- Session restoration
- Profile management
- Discovery and filtering
- Recommendations
- Connections
- Messaging
- Clubs
- Membership requests
- Announcements
- Activities
- Activity interest
- Companion invitations
- Reports
- Club manager functionality
- Administrator functionality

The revised backend endpoints require another round of manual integration testing.

Additional manual test information is available in:

```text
docs/manual-tests.md
```

## Known Backend Limitations

The following items are currently pending or unavailable:

- Actual email delivery for verification and password recovery
- An endpoint for listing outgoing pending connection requests
- An endpoint for listing invitations sent by the current user
- Restoration of the interested-students endpoint used by the frontend

Activity interest tracking requires the following endpoint to be restored:

```text
GET /api/activities/:id/interested
```

## Security

Sensitive values such as MongoDB credentials, JWT secrets, and production environment variables must remain in local environment files and must not be committed to the repository.

Development verification codes and password reset tokens must not be exposed in production.

## AI Usage

AI assistance used during the project is documented in `AI_USAGE.md`.

The documentation records the tools used, how AI assisted the project, and the relevant project work where required.