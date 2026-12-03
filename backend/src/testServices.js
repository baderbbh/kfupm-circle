import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import connectDB from './config/db.js';

import User from './models/User.js';
import Profile from './models/Profile.js';
import Club from './models/Club.js';
import Membership from './models/Membership.js';
import Announcement from './models/Announcement.js';
import Activity from './models/Activity.js';
import EventInterest from './models/EventInterest.js';
import Connection from './models/Connection.js';
import Message from './models/Message.js';
import Invitation from './models/Invitation.js';
import Report from './models/Report.js';

import {
  createUser,
  findUserByEmail,
  findUserById,
  verifyUser,
  updateUserStatus,
  deleteUser
} from './services/userService.js';

import {
  getProfile,
  createProfile,
  updateProfile,
  getStudentById,
  searchStudents,
  getRecommendations
} from './services/profileService.js';

import {
  getClubs,
  getClubById,
  createClubProposal,
  updateClub,
  approveClub,
  rejectClub
} from './services/clubService.js';

import {
  requestMembership,
  getClubMembers,
  getMembershipRequests,
  approveMembership,
  rejectMembership
} from './services/membershipService.js';

import {
  getAnnouncements,
  createAnnouncement
} from './services/announcementService.js';

import {
  getActivities,
  getActivityById,
  createActivity,
  updateActivity,
  cancelActivity,
  markEventInterest,
  getInterestedStudents,
  findCompanions
} from './services/activityService.js';

import {
  sendConnectionRequest,
  getConnections,
  getConnectionRequests,
  acceptConnection,
  rejectConnection
} from './services/connectionService.js';

import {
  getConversation,
  sendMessage
} from './services/messageService.js';

import {
  getInvitations,
  createInvitation,
  acceptInvitation,
  declineInvitation
} from './services/invitationService.js';

import {
  createReport,
  getReports,
  resolveReport,
  dismissReport
} from './services/reportService.js';

const testId = Date.now();
const userIds = [];
const clubIds = [];
const activityIds = [];

// check that a test fails as expected
async function expectError(name, action, expected) {
  await assert.rejects(action, expected);
  console.log('Passed:', name);
}

await connectDB();

try {
  // read existing sample data
  const ahmed = await findUserByEmail('ahmed@example.com');
  assert.ok(ahmed);

  const profile = await getProfile(ahmed._id);
  assert.ok(profile);

  console.log('Existing user:', ahmed.name);
  console.log('Existing profile:', profile.major);
  console.log('Existing clubs:', (await getClubs()).length);
  console.log('Existing activities:', (await getActivities()).length);
  console.log('Existing connections:', (await getConnections(ahmed._id)).length);
  console.log('Existing invitations:', (await getInvitations(ahmed._id)).length);
  console.log('Existing reports:', (await getReports()).length);

  // test user creation
  const user1 = await createUser({
    name: 'Test Student 1',
    email: `test1-${testId}@example.com`,
    passwordHash: 'test-only-placeholder'
  });

  userIds.push(user1._id);

  const user2 = await createUser({
    name: 'Test Student 2',
    email: `test2-${testId}@example.com`,
    passwordHash: 'test-only-placeholder'
  });

  userIds.push(user2._id);

  const user3 = await createUser({
    name: 'Test Student 3',
    email: `test3-${testId}@example.com`,
    passwordHash: 'test-only-placeholder'
  });

  userIds.push(user3._id);

  assert.ok(await findUserById(user1._id));
  assert.ok(await findUserByEmail(user1.email));

  const verified = await verifyUser(user1._id);
  assert.equal(verified.isVerified, true);

  const suspended = await updateUserStatus(user1._id, 'suspended');
  assert.equal(suspended.accountStatus, 'suspended');

  await updateUserStatus(user1._id, 'active');

  console.log('Passed: User services');

  // test user validation
  await expectError('Duplicate email', () =>
    createUser({
      name: 'Duplicate Student',
      email: user1.email,
      passwordHash: 'test-only-placeholder'
    }),
    { code: 11000 }
  );

  await expectError('Missing required email', () =>
    createUser({
      name: 'Invalid Student',
      passwordHash: 'test-only-placeholder'
    }),
    /email.*required/i
  );

  await expectError('Invalid account status', () =>
    updateUserStatus(user1._id, 'invalid'),
    /enum/i
  );

  // test profiles
  const profileData = {
    major: 'Software Engineering',
    courses: ['SWE 363'],
    interests: ['Programming'],
    hobbies: ['Football'],
    preferredActivities: ['Workshops'],
    bio: 'Test profile'
  };

  await createProfile(user1._id, profileData);
  await createProfile(user2._id, profileData);

  assert.ok(await getProfile(user1._id));
  assert.ok(await getStudentById(user1._id));

  const updatedProfile = await updateProfile(user1._id, {
    ...profileData,
    bio: 'Updated test profile'
  });

  assert.equal(updatedProfile.bio, 'Updated test profile');

  await expectError('Duplicate profile', () =>
    createProfile(user1._id, profileData),
    { code: 11000 }
  );

  const students = await searchStudents({
    major: 'Software Engineering'
  });

  assert.ok(students.some(student =>
    student.user._id.toString() === user2._id.toString()
  ));

  const recommendations = await getRecommendations(user1._id);

  assert.ok(recommendations.some(student =>
    student.user._id.toString() === user2._id.toString()
    && student.score === 3
  ));

  assert.ok(!recommendations.some(student =>
    student.user._id.toString() === user1._id.toString()
  ));

  console.log('Passed: Profile, search and recommendation services');

  // test clubs
  const clubData = {
    name: `Test Club ${testId}`,
    description: 'Test club description',
    interests: ['Programming'],
    contactEmail: 'test@example.com'
  };

  const club = await createClubProposal(user1._id, clubData);
  clubIds.push(club._id);

  assert.equal(club.status, 'pending');

  const approvedClub = await approveClub(club._id);
  assert.equal(approvedClub.status, 'approved');

  const updatedClub = await updateClub(club._id, {
    ...clubData,
    description: 'Updated club description'
  });

  assert.equal(updatedClub.description, 'Updated club description');
  assert.ok(await getClubById(club._id));

  const rejectedClub = await createClubProposal(user1._id, {
    ...clubData,
    name: `Rejected Club ${testId}`
  });

  clubIds.push(rejectedClub._id);

  assert.equal(
    (await rejectClub(rejectedClub._id)).status,
    'rejected'
  );

  console.log('Passed: Club services');

  // test memberships
  const membership = await requestMembership(club._id, user2._id);

  assert.equal(membership.status, 'pending');

  assert.ok((await getMembershipRequests(club._id)).length > 0);

  await expectError('Duplicate membership', () =>
    requestMembership(club._id, user2._id),
    /Membership already exists/
  );

  const approvedMembership = await approveMembership(
    club._id,
    membership._id
  );

  assert.equal(approvedMembership.status, 'approved');
  assert.equal((await getClubMembers(club._id)).length, 1);

  const membership2 = await requestMembership(club._id, user3._id);

  assert.equal(
    (await rejectMembership(club._id, membership2._id)).status,
    'rejected'
  );

  console.log('Passed: Membership services');

  // test announcements
  await createAnnouncement(club._id, user1._id, {
    title: 'Test Announcement',
    message: 'Test announcement message'
  });

  assert.equal((await getAnnouncements(club._id)).length, 1);

  console.log('Passed: Announcement services');

  // test activities
  const activityData = {
    title: 'Test Workshop',
    description: 'Test activity',
    dateTime: new Date(Date.now() + 86400000),
    location: 'Building 22'
  };

  const activity = await createActivity(club._id, activityData);
  activityIds.push(activity._id);

  assert.equal(activity.status, 'active');
  assert.ok(await getActivityById(activity._id));

  const updatedActivity = await updateActivity(activity._id, {
    ...activityData,
    location: 'Building 24'
  });

  assert.equal(updatedActivity.location, 'Building 24');

  // test event interests
  await markEventInterest(activity._id, user1._id);
  await markEventInterest(activity._id, user2._id);
  await markEventInterest(activity._id, user2._id);

  const interested = await getInterestedStudents(activity._id);
  assert.equal(interested.length, 2);

  const companions = await findCompanions(activity._id, user1._id);

  assert.equal(companions.length, 1);
  assert.equal(
    companions[0].user._id.toString(),
    user2._id.toString()
  );

  console.log('Passed: Activity and companion services');

  // test connections
  const connection = await sendConnectionRequest(user1._id, user2._id);

  assert.equal(connection.status, 'pending');

  assert.ok((await getConnectionRequests(user2._id)).length > 0);

  await expectError('Duplicate connection', () =>
    sendConnectionRequest(user1._id, user2._id),
    /Connection already exists/
  );

  await expectError('Reversed duplicate connection', () =>
    sendConnectionRequest(user2._id, user1._id),
    /Connection already exists/
  );

  await expectError('Self connection', () =>
    sendConnectionRequest(user1._id, user1._id),
    /Cannot connect with yourself/
  );

  assert.equal(
    await acceptConnection(connection._id, user3._id),
    null
  );

  const accepted = await acceptConnection(connection._id, user2._id);
  assert.equal(accepted.status, 'accepted');

  assert.equal((await getConnections(user1._id)).length, 1);

  const connection2 = await sendConnectionRequest(user1._id, user3._id);

  assert.equal(
    (await rejectConnection(connection2._id, user3._id)).status,
    'rejected'
  );

  console.log('Passed: Connection services');

  // test messages
  await sendMessage(user1._id, user2._id, 'Hello');
  await sendMessage(user2._id, user1._id, 'Hi');

  const messages = await getConversation(user1._id, user2._id);

  assert.equal(messages.length, 2);

  await expectError('Self message', () =>
    sendMessage(user1._id, user1._id, 'Hello'),
    /Cannot send a message to yourself/
  );

  await expectError('Nonexistent receiver', () =>
    sendMessage(
      user1._id,
      new mongoose.Types.ObjectId(),
      'Hello'
    ),
    /User not found/
  );

  console.log('Passed: Message services');

  // test invitations
  const invitationData = {
    receiverId: user2._id,
    type: 'event',
    activityId: activity._id,
    title: 'Test Invitation',
    dateTime: activity.dateTime,
    location: activity.location
  };

  const invitation = await createInvitation(
    user1._id,
    invitationData
  );

  assert.equal(invitation.status, 'pending');

  await expectError('Duplicate invitation', () =>
    createInvitation(user1._id, invitationData),
    /Invitation already exists/
  );

  assert.ok((await getInvitations(user2._id)).length > 0);

  const acceptedInvitation = await acceptInvitation(
    invitation._id,
    user2._id
  );

  assert.equal(acceptedInvitation.status, 'accepted');

  const invitation2 = await createInvitation(user1._id, {
    ...invitationData,
    title: 'Second Test Invitation'
  });

  assert.equal(
    (await declineInvitation(invitation2._id, user2._id)).status,
    'declined'
  );

  console.log('Passed: Invitation services');

  // test reports
  const reportData = {
    targetType: 'club',
    targetId: club._id,
    reason: 'Test report',
    details: 'Test report details'
  };

  const report = await createReport(user2._id, reportData);

  assert.equal(report.status, 'pending');

  const resolved = await resolveReport(
    report._id,
    user1._id,
    'Test resolution'
  );

  assert.equal(resolved.status, 'resolved');

  const report2 = await createReport(user2._id, reportData);

  assert.equal(
    (await dismissReport(
      report2._id,
      user1._id,
      'Test dismissal'
    )).status,
    'dismissed'
  );

  await expectError('Invalid report target', () =>
    createReport(user2._id, {
      ...reportData,
      targetId: new mongoose.Types.ObjectId()
    }),
    /Club not found/
  );

  console.log('Passed: Report services');

  // test cancelling activity
  const cancelled = await cancelActivity(activity._id);
  assert.equal(cancelled.status, 'cancelled');

  await expectError('Interest in cancelled activity', () =>
    markEventInterest(activity._id, user3._id),
    /Activity not found/
  );

  console.log('Passed: Activity cancellation');

  // test deleting user
  const deleted = await deleteUser(user3._id);
  assert.ok(deleted);
  assert.equal(await findUserById(user3._id), null);

  console.log('Passed: User deletion');

  console.log('\nAll service tests passed');

} catch (error) {
  console.error('Test failed:', error.message);
  process.exitCode = 1;

} finally {
  try {
    // remove temporary test data
    await Report.deleteMany({
      reporterId: { $in: userIds }
    });

    await Invitation.deleteMany({
      senderId: { $in: userIds }
    });

    await Message.deleteMany({
      senderId: { $in: userIds }
    });

    await Connection.deleteMany({
      senderId: { $in: userIds }
    });

    await EventInterest.deleteMany({
      activityId: { $in: activityIds }
    });

    await Announcement.deleteMany({
      clubId: { $in: clubIds }
    });

    await Membership.deleteMany({
      clubId: { $in: clubIds }
    });

    await Activity.deleteMany({
      _id: { $in: activityIds }
    });

    await Club.deleteMany({
      _id: { $in: clubIds }
    });

    await Profile.deleteMany({
      userId: { $in: userIds }
    });

    await User.deleteMany({
      _id: { $in: userIds }
    });

    console.log('Temporary test data removed');

  } finally {
    await mongoose.disconnect();
  }
}