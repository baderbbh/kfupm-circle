---

# Phase 5: Full-Stack Integration Testing

## Test Overview

Final integration testing was performed on December 5, 2026, after integrating the updated backend API with the React frontend.

The tests verify that the frontend communicates correctly with the Express backend and MongoDB database.

The previous sections document Phase 4 testing using temporary frontend data. The following sections document Phase 5 testing using the integrated backend.

## Test Environment

| Component | Configuration |
|-----------|---------------|
| Operating system | Windows |
| Frontend | React and Vite |
| Backend | Node.js and Express |
| Database | MongoDB Atlas |
| Frontend URL | http://localhost:5173 |
| Backend API | http://localhost:5000/api |
| Git branch | frontend-integration |
| Base integration commit | cf6b719 |
| Testing method | Manual browser testing |

The backend and frontend were running locally during testing.

Development verification codes and password reset tokens were used because real email delivery is planned for Phase 6.

## Batch 1: Authentication

| ID | Test | Expected Result | Result |
|----|------|-----------------|--------|
| INT-AUTH-01 | Register a new student account | Account is created and the verification page opens. | Passed |
| INT-AUTH-02 | Enter an incorrect verification code | An error message appears. | Passed |
| INT-AUTH-03 | Request a new verification code | A new development verification code is available. | Passed |
| INT-AUTH-04 | Verify the account using the correct code | Profile setup opens. | Passed |
| INT-AUTH-05 | Complete the student profile | The student dashboard opens. | Passed |
| INT-AUTH-06 | Refresh the application | The signed-in session is restored. | Passed |
| INT-AUTH-07 | Sign out | The login page opens. | Passed |
| INT-AUTH-08 | Sign in with an incorrect password | Login is rejected and an error appears. | Passed |
| INT-AUTH-09 | Sign in with the correct password | The student dashboard opens. | Passed |
| INT-AUTH-10 | Request a password reset | The development reset option is available. | Passed |
| INT-AUTH-11 | Enter mismatched new passwords | A password validation error appears. | Passed |
| INT-AUTH-12 | Reset the password using valid matching passwords | The password is updated and the login page opens. | Passed |
| INT-AUTH-13 | Sign in using the old password | Login is rejected. | Passed |
| INT-AUTH-14 | Sign in using the new password | Login succeeds. | Passed |

**Batch result:** 14/14 passed.

## Batch 2: Student Functionality

| ID | Test | Expected Result | Result |
|----|------|-----------------|--------|
| INT-STU-01 | Edit the student profile | Updated information remains saved after refreshing. | Passed |
| INT-STU-02 | Open student discovery | Students are retrieved from the backend. | Passed |
| INT-STU-03 | Search and filter students | Matching students are displayed. | Passed |
| INT-STU-04 | View student recommendations | Recommended students are displayed. | Passed |
| INT-STU-05 | Open another student's profile | Correct student information appears. | Passed |
| INT-STU-06 | Send a connection request | The request is submitted successfully. | Passed |
| INT-STU-07 | Accept a connection request | Both students become connected. | Passed |
| INT-STU-08 | Reject a connection request | The request is removed from the pending list. | Passed |
| INT-STU-09 | Send private messages | Messages appear in both connected accounts. | Passed |
| INT-STU-10 | Browse and search clubs | Relevant clubs are displayed. | Passed |
| INT-STU-11 | Open club details | Club information and announcements are displayed. | Passed |
| INT-STU-12 | Request club membership | The membership request is submitted successfully. | Passed |
| INT-STU-13 | Submit a club proposal | The proposal is submitted for administrator approval. | Passed |
| INT-STU-14 | Browse campus activities | Available activities are displayed without API errors. | Passed |
| INT-STU-15 | Mark interest in an activity | The activity is marked as interested. | Passed |
| INT-STU-16 | Refresh after marking interest | The student's interest status remains saved. | Passed |
| INT-STU-17 | Find companions for an activity | Other interested students are displayed. | Passed |
| INT-STU-18 | Send a companion invitation | The invitation is submitted successfully. | Passed |
| INT-STU-19 | Accept an invitation | The invitation status changes to accepted. | Passed |
| INT-STU-20 | Decline an invitation | The invitation status changes to declined. | Passed |
| INT-STU-21 | Send a personal invitation | The receiving student receives the invitation. | Passed |
| INT-STU-22 | Report a student | The report is submitted successfully. | Passed |
| INT-STU-23 | Report a club | The report is submitted successfully. | Passed |
| INT-STU-24 | Report an activity | The report is submitted successfully. | Passed |

**Batch result:** 24/24 passed.

## Batch 3: Club Manager Functionality

| ID | Test | Expected Result | Result |
|----|------|-----------------|--------|
| INT-CLUB-01 | Sign in as a club manager | The club manager workspace opens. | Passed |
| INT-CLUB-02 | Update club information | Changes remain saved after refreshing. | Passed |
| INT-CLUB-03 | Approve a membership request | The student appears in the members list. | Passed |
| INT-CLUB-04 | Reject a membership request | The request is removed from the pending list. | Passed |
| INT-CLUB-05 | Publish an announcement | The announcement is visible to students. | Passed |
| INT-CLUB-06 | Create an activity | The activity appears in manager and student views. | Passed |
| INT-CLUB-07 | Edit an activity | Updated information appears in student views. | Passed |
| INT-CLUB-08 | Cancel an activity | The activity disappears from the active activities list. | Passed |
| INT-CLUB-09 | Send a club invitation | The receiving student receives the invitation. | Passed |

**Batch result:** 9/9 passed.

## Batch 4: Administrator Functionality

| ID | Test | Expected Result | Result |
|----|------|-----------------|--------|
| INT-ADM-01 | Suspend and reactivate a student account | The account status changes correctly and login access is restored after reactivation. | Passed |
| INT-ADM-02 | Delete a test student account | The account is removed and can no longer sign in. | Passed |
| INT-ADM-03 | Approve and reject club proposals | Both decisions are saved correctly. | Passed |
| INT-ADM-04 | Create, rename, and delete a category | All three operations complete successfully. | Passed |
| INT-ADM-05 | View platform activities | Active and cancelled activities are displayed. | Passed |
| INT-ADM-06 | Edit an active activity | Updated information is reflected in student views. | Passed |
| INT-ADM-07 | Remove an activity | The activity disappears from student views. | Passed |
| INT-ADM-08 | Resolve and dismiss reports | Both decisions and decision notes are saved correctly. | Passed |

**Batch result:** 8/8 passed.

## Integration Test Summary

| Test Category | Total | Passed | Failed | Not Run |
|---------------|------:|-------:|-------:|--------:|
| Authentication | 14 | 14 | 0 | 0 |
| Student functionality | 24 | 24 | 0 | 0 |
| Club manager functionality | 9 | 9 | 0 | 0 |
| Administrator functionality | 8 | 8 | 0 | 0 |
| **Total** | **55** | **55** | **0** | **0** |

**Pass rate:** 100%

## Backend Compatibility Checks

Additional attention was given to functionality affected by the revised backend API:

- Account verification
- Password recovery and reset
- Profile creation and updates
- Connection requests
- Club proposals
- Membership request management
- Activity creation and editing
- Persistent activity interest
- Companion matching and invitations
- Administrator student management
- Administrator activity management
- Category management
- API error handling

The restored interested-students endpoint was verified through activity interest persistence testing.

The new companion invitation endpoint was verified by sending an invitation between interested students.

Password recovery was verified using development reset tokens and by confirming that the old password no longer worked after resetting.

## Frontend Build Checks

Run the following commands from the frontend folder:

```bash
npm run build
npm run lint
```

The frontend compatibility updates previously passed the production build and ESLint checks without errors.

A final build and lint check will be performed before merging the frontend integration branch into main.

## Current Phase 5 Limitations

- Real email delivery is not yet configured for email verification and password recovery.
- Outgoing pending connection requests do not have a dedicated listing endpoint.
- Sent invitations do not have a dedicated listing endpoint.
- Some React Hook lint warnings remain.

Real email delivery and production deployment testing are planned for Phase 6.

## Conclusion

All 55 manual integration tests passed during final Phase 5 browser testing.

The tested frontend functionality works with the updated backend API and persistent database.

Production configuration, public deployment, real email delivery, and live application testing will be completed during Phase 6.