# KFUPM Circle
**SWE363 · Section 01 · Team 7**

KFUPM Circle is a campus social platform for KFUPM students. It helps students discover classmates who share their courses and interests, connect with other students, join clubs, communicate with their connections, and find companions for campus activities.

## Phase 5: Full-Stack Integration

Phase 5 connects the React front end from Phase 4 to the Node.js, Express, and MongoDB backend.

The application now uses real API requests and database data instead of the temporary front-end mock data used during Phase 4.

## Figma Prototype

[View our Figma prototype](https://swe363-sec1-team7.figma.site)

## Main Features

- Account registration and sign-in
- Email verification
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
- Personal, club, and activity invitations
- Club manager workspace
- Administrative account management
- Club proposal approval and rejection
- Category management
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

## 1. Clone the Repository

```bash
git clone https://github.com/baderbbh/kfupm-circle.git
cd kfupm-circle
```

## 2. Configure the Backend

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

Start the backend using the development command documented in the backend project files.

The local API should be available at:

```text
http://localhost:5000/api
```

## 3. Configure the Front End

Open another terminal and move to the frontend folder:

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

If the backend is running at another address, create a `.env` file inside the `frontend` folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Change the value when using a deployed backend.

## 4. Start the Front End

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
3. Complete a student profile.
4. Add a major, courses, interests, hobbies, and preferred activities.
5. Discover and filter other students.
6. View recommended students.
7. Send and respond to connection requests.
8. Message accepted connections.
9. Browse clubs.
10. Request club membership.
11. View club announcements.
12. Propose a new community.
13. Browse activities.
14. Mark interest in an activity.
15. Find interested companions.
16. Send and respond to invitations.
17. Report students, clubs, or activities when needed.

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

1. View platform accounts.
2. Suspend or reactivate accounts.
3. Delete permitted accounts.
4. Review pending club proposals.
5. Approve or reject club proposals.
6. Manage profile and discovery categories.
7. View platform activities.
8. Review submitted reports.
9. Resolve or dismiss reports with a decision note.

## Authentication

Authentication uses JSON Web Tokens.

After login or email verification, the frontend stores the authentication token and sends it with protected API requests.

Protected requests use:

```text
Authorization: Bearer <token>
```

The application restores the signed-in session when the page is refreshed while a valid token is available.

## Email Verification

During development, the backend does not send a real email.

The development verification code may be returned by the backend and displayed in the verification interface to make local testing easier.

Production email delivery is outside the current project scope.

## Password Recovery

Forgot-password and reset-password functionality are not currently implemented because the backend does not provide password recovery API endpoints.

The old Phase 4 demo password-recovery pages were removed during Phase 5 integration.

## API Integration

The frontend communicates with the backend through service files inside:

```text
frontend/src/services/
```

These services cover:

- authentication
- profiles
- students
- categories
- connections
- messages
- clubs
- activities
- invitations
- reports
- administration

This keeps API logic separate from the React page components.

## Error and Loading Handling

Integrated pages include states for:

- loading data
- successful operations
- API errors
- empty results
- disabled actions while requests are being processed

Users are shown appropriate messages instead of Phase 4 mock responses.

## Phase 4 Mock Data

The temporary mock student data and simulated actions used during Phase 4 were removed during Phase 5.

The main application now uses backend API responses and MongoDB data.

## Testing

The frontend was checked using:

```bash
npm run lint
npm run build
```

The production build completes successfully.

Manual browser testing covers the main integrated flows for:

- registration
- verification
- login and logout
- session restoration
- profile management
- discovery and filtering
- recommendations
- connections
- messaging
- clubs
- membership requests
- announcements
- activities
- activity interest
- invitations
- reports
- club manager functionality
- administrator functionality

Additional manual test information is available in:

```text
docs/manual-tests.md
```

## Known Backend Limitations

The current backend does not provide some optional functionality, including:

- password recovery endpoints
- a persistent endpoint for listing outgoing pending connection requests
- a persistent endpoint for listing invitations sent by the current user
- administrator edit/delete endpoints specifically for platform activities

The frontend does not simulate these missing backend features.

## Security

Sensitive values such as:

- MongoDB credentials
- JWT secrets
- production environment variables

must remain in local environment files and must not be committed to the repository.

## AI Usage

AI assistance used during the project is documented in `AI_USAGE.md`.

The documentation records the tools used, how AI assisted the project, and the relevant project work where required.