// API tests: every route, validation rule, permission check, and status code.
// The services are replaced with the in-memory stand-in in fakeDb.js, so the
// tests run without MongoDB:  npm test
import { test, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

const fake = await import('./fakeDb.js');
const services = {
  userService: fake.userService,
  authService: fake.authService,
  profileService: fake.profileService,
  categoryService: fake.categoryService,
  clubService: fake.clubService,
  membershipService: fake.membershipService,
  announcementService: fake.announcementService,
  activityService: fake.activityService,
  connectionService: fake.connectionService,
  messageService: fake.messageService,
  invitationService: fake.invitationService,
  reportService: fake.reportService,
  adminService: fake.adminService,
};
for (const [name, fns] of Object.entries(services)) {
  mock.module(new URL(`../src/services/${name}.js`, import.meta.url).href, { namedExports: fns });
}

const { default: app } = await import('../src/app.js');
const { default: nodemailer } = await import('nodemailer');
const { useTransport } = await import('../src/utils/mailer.js');

// Emails are built by Nodemailer's JSON transport and kept in an outbox
// instead of being sent.
const outbox = [];
const jsonTransport = nodemailer.createTransport({ jsonTransport: true });
const recordingTransport = {
  async sendMail(message) {
    const info = await jsonTransport.sendMail(message);
    outbox.push(JSON.parse(info.message));
    return info;
  },
};
const failingTransport = { async sendMail() { throw new Error('SMTP server is down'); } };
useTransport(recordingTransport);
const lastEmailTo = (address) => [...outbox].reverse().find((m) => m.to[0].address === address);
const { hashPassword } = await import('../src/utils/password.js');
const { signToken } = await import('../src/utils/token.js');
const { insert, models, store } = fake;

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(() => server.close());

async function api(method, path, { token, body, raw, origin } = {}) {
  const headers = {};
  if (origin) headers.Origin = origin;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  return { status: response.status, body: await response.json() };
}

// Error format: { success: false, message } (+ errors for validation)
function expectError(res, status, message) {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.success, false);
  assert.equal(typeof res.body.message, 'string');
  if (message) assert.match(res.body.message, message);
  const allowed = res.body.errors ? ['success', 'message', 'errors'] : ['success', 'message'];
  assert.deepEqual(Object.keys(res.body), allowed);
}

// Validation format: { success: false, message: 'Invalid input', errors: { field: message } }
function expectInvalid(res, fields) {
  expectError(res, 400, /^Invalid input$/);
  assert.equal(typeof res.body.errors, 'object');
  if (fields) assert.deepEqual(Object.keys(res.body.errors).sort(), [...fields].sort());
  for (const message of Object.values(res.body.errors)) assert.equal(typeof message, 'string');
}

function expectOk(res, status = 200) {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.success, true);
  assert.ok('data' in res.body);
  return res.body.data;
}

async function addAccount(name, email, role = 'student', extra = {}) {
  const user = await insert(models.User, {
    name, email, role, isVerified: true, passwordHash: await hashPassword('Password123'), ...extra,
  });
  return { user, id: user._id.toString(), token: signToken(user) };
}

const inAWeek = () => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
const MISSING = '64b000000000000000000000';

// Shared accounts for the resource tests
let admin; let manager; let otherManager; let sara; let omar; let lina;
let club; let otherClub;

before(async () => {
  admin = await addAccount('Admin', 'admin@kfupm.edu.sa', 'admin');
  manager = await addAccount('Club Manager', 'manager@kfupm.edu.sa', 'manager');
  otherManager = await addAccount('Other Manager', 'other.manager@kfupm.edu.sa', 'manager');
  sara = await addAccount('Sara Ahmed', 's1@kfupm.edu.sa');
  omar = await addAccount('Omar Khalid', 's2@kfupm.edu.sa');
  lina = await addAccount('Lina Saad', 's3@kfupm.edu.sa');

  club = await insert(models.Club, {
    name: 'AI Club', description: 'Machine learning projects', interests: ['AI'],
    contactEmail: 'ai@kfupm.edu.sa', managerId: manager.user._id, status: 'approved', createdBy: manager.user._id,
  });
  otherClub = await insert(models.Club, {
    name: 'Chess Club', description: 'Weekly chess games', interests: ['Chess'],
    contactEmail: 'chess@kfupm.edu.sa', managerId: otherManager.user._id, status: 'approved', createdBy: otherManager.user._id,
  });
  await insert(models.Profile, { userId: omar.user._id, major: 'Computer Science', courses: ['SWE 363'], interests: ['AI'] });
  await insert(models.Profile, { userId: lina.user._id, major: 'Software Engineering', courses: ['ICS 343'], interests: ['Chess'] });
});

// ---------------------------------------------------------------- response format (Task 3)

test('response format', async () => {
  const health = await api('GET', '/health');
  expectOk(health);
  assert.deepEqual(Object.keys(health.body), ['success', 'message', 'data']);

  // lists: { success, data: [] }
  const list = await api('GET', '/categories');
  expectOk(list);
  assert.deepEqual(Object.keys(list.body), ['success', 'data']);
  assert.ok(Array.isArray(list.body.data));

  expectError(await api('GET', '/nope'), 404, /not found/);
  expectError(await api('POST', '/auth/login', { raw: '{bad json' }), 400, /JSON/);
});

// ---------------------------------------------------------------- auth (44-49)

test('signup validates input and rejects duplicates', async () => {
  const bad = await api('POST', '/auth/signup', { body: { name: 'A', email: 'x@gmail.com', password: 'short' } });
  expectInvalid(bad, ['email', 'name', 'password']);
  assert.match(bad.body.errors.email, /KFUPM/);

  expectInvalid(await api('POST', '/auth/signup', { body: { name: 'Ali', email: 'ali@kfupm.edu.sa', password: 'onlyletters' } }), ['password']);

  const created = expectOk(await api('POST', '/auth/signup', {
    body: { name: 'Ali Hassan', email: 'Ali@KFUPM.edu.sa', password: 'Secret123' },
  }), 201);
  assert.equal(created.user.email, 'ali@kfupm.edu.sa');
  assert.equal(created.user.isVerified, false);
  assert.match(created.verification.devCode, /^[0-9]{6}$/);
  assert.equal(created.user.passwordHash, undefined);

  const stored = [...store.get('User').values()].find((u) => u.email === 'ali@kfupm.edu.sa');
  assert.match(stored.passwordHash, /^\$2[aby]\$/, 'password is stored as a bcrypt hash');
  assert.notEqual(stored.verificationCodeHash, created.verification.devCode, 'code is stored hashed');

  expectError(await api('POST', '/auth/signup', {
    body: { name: 'Ali Again', email: 'ali@kfupm.edu.sa', password: 'Secret123' },
  }), 409, /already registered/);
});

test('verify, login, me, and logout', async () => {
  const signup = expectOk(await api('POST', '/auth/signup', {
    body: { name: 'Noura Faisal', email: 'noura@kfupm.edu.sa', password: 'Secret123' },
  }), 201);

  // cannot sign in before verifying
  expectError(await api('POST', '/auth/login', { body: { email: 'noura@kfupm.edu.sa', password: 'Secret123' } }), 403, /Verify your email/);

  // wrong and malformed codes
  const wrongCode = signup.verification.devCode === '000000' ? '111111' : '000000';
  expectError(await api('POST', '/auth/verify', { body: { email: 'noura@kfupm.edu.sa', code: wrongCode } }), 400, /not correct/);
  expectInvalid(await api('POST', '/auth/verify', { body: { email: 'noura@kfupm.edu.sa', code: '12ab' } }), ['code']);
  expectError(await api('POST', '/auth/verify', { body: { email: 'nobody@kfupm.edu.sa', code: '123456' } }), 400);

  // expired code
  const record = [...store.get('User').values()].find((u) => u.email === 'noura@kfupm.edu.sa');
  record.verificationExpiresAt = new Date(Date.now() - 1000);
  expectError(await api('POST', '/auth/verify', { body: { email: 'noura@kfupm.edu.sa', code: signup.verification.devCode } }), 400, /expired/);

  // resend gives a new code; unknown emails get the same reply without a code
  const resent = expectOk(await api('POST', '/auth/resend-code', { body: { email: 'noura@kfupm.edu.sa' } }));
  assert.match(resent.verification.devCode, /^[0-9]{6}$/);
  assert.equal(expectOk(await api('POST', '/auth/resend-code', { body: { email: 'nobody@kfupm.edu.sa' } })), null);

  const verified = expectOk(await api('POST', '/auth/verify', {
    body: { email: 'noura@kfupm.edu.sa', code: resent.verification.devCode },
  }));
  assert.equal(verified.user.isVerified, true);
  assert.ok(verified.token);
  expectError(await api('POST', '/auth/verify', {
    body: { email: 'noura@kfupm.edu.sa', code: resent.verification.devCode },
  }), 409, /already verified/);

  // login
  expectError(await api('POST', '/auth/login', { body: { email: 'noura@kfupm.edu.sa', password: 'Wrong1234' } }), 401, /not correct/);
  expectError(await api('POST', '/auth/login', { body: { email: 'ghost@kfupm.edu.sa', password: 'Secret123' } }), 401);
  expectInvalid(await api('POST', '/auth/login', { body: { email: 'noura@kfupm.edu.sa' } }), ['password']);
  const login = expectOk(await api('POST', '/auth/login', { body: { email: 'NOURA@kfupm.edu.sa', password: 'Secret123' } }));
  assert.equal(login.hasProfile, false);

  const me = expectOk(await api('GET', '/auth/me', { token: login.token }));
  assert.equal(me.user.email, 'noura@kfupm.edu.sa');
  assert.equal(me.profile, null);

  // logout revokes this token only
  expectOk(await api('POST', '/auth/logout', { token: login.token }));
  expectError(await api('GET', '/auth/me', { token: login.token }), 401, /signed out/);
  expectOk(await api('GET', '/auth/me', { token: verified.token }));
});

test('forgot and reset password', async () => {
  const user = await addAccount('Reset Me', 'reset@kfupm.edu.sa');

  // same reply for unknown emails, without a token
  const unknown = await api('POST', '/auth/forgot-password', { body: { email: 'ghost@kfupm.edu.sa' } });
  expectOk(unknown);
  assert.equal(unknown.body.data, null);

  const forgot = await api('POST', '/auth/forgot-password', { body: { email: 'reset@kfupm.edu.sa' } });
  assert.equal(forgot.body.message, unknown.body.message);
  const token = expectOk(forgot).devToken;
  assert.match(token, /^[0-9a-f]{64}$/);

  const wrong = 'a'.repeat(64);
  expectError(await api('POST', '/auth/reset-password', { body: { email: 'reset@kfupm.edu.sa', token: wrong, password: 'NewPass123' } }), 400, /not valid/);
  expectInvalid(await api('POST', '/auth/reset-password', { body: { email: 'reset@kfupm.edu.sa', token, password: 'weak' } }), ['password']);
  expectInvalid(await api('POST', '/auth/reset-password', { body: { email: 'reset@kfupm.edu.sa', token: 'short', password: 'NewPass123' } }), ['token']);

  expectOk(await api('POST', '/auth/reset-password', { body: { email: 'reset@kfupm.edu.sa', token, password: 'NewPass123' } }));
  expectError(await api('POST', '/auth/login', { body: { email: 'reset@kfupm.edu.sa', password: 'Password123' } }), 401);
  expectOk(await api('POST', '/auth/login', { body: { email: 'reset@kfupm.edu.sa', password: 'NewPass123' } }));

  // a link works only once
  expectError(await api('POST', '/auth/reset-password', { body: { email: 'reset@kfupm.edu.sa', token, password: 'Another123' } }), 400);

  // expired link
  const again = expectOk(await api('POST', '/auth/forgot-password', { body: { email: 'reset@kfupm.edu.sa' } })).devToken;
  store.get('User').get(user.id).passwordResetExpiresAt = new Date(Date.now() - 1000);
  expectError(await api('POST', '/auth/reset-password', { body: { email: 'reset@kfupm.edu.sa', token: again, password: 'Another123' } }), 400, /expired/);
});

test('authentication failures', async () => {
  expectError(await api('GET', '/auth/me'), 401, /sign in/);
  expectError(await api('GET', '/auth/me', { token: 'not-a-token' }), 401);

  const forged = jwt.sign({ sub: sara.id, role: 'admin' }, 'wrong-secret', { jwtid: 'x' });
  expectError(await api('GET', '/admin/students', { token: forged }), 401);

  const expired = jwt.sign({ sub: sara.id, role: 'student' }, 'test-secret', { expiresIn: -10, jwtid: 'y' });
  expectError(await api('GET', '/auth/me', { token: expired }), 401, /expired/);

  // disabled seed accounts cannot sign in
  await insert(models.User, { name: 'Seed', email: 'seed@example.com', passwordHash: 'disabled-demo-account', isVerified: true });
  expectError(await api('POST', '/auth/login', { body: { email: 'seed@example.com', password: 'disabled-demo-account' } }), 401);

  // a token for a deleted account stops working
  const gone = await addAccount('Gone', 'gone@kfupm.edu.sa');
  store.get('User').delete(gone.id);
  expectError(await api('GET', '/auth/me', { token: gone.token }), 401);
});

test('suspended accounts are blocked', async () => {
  const user = await addAccount('Suspended', 'suspended@kfupm.edu.sa');
  expectOk(await api('PUT', `/admin/students/${user.id}`, { token: admin.token, body: { accountStatus: 'suspended' } }));
  expectError(await api('GET', '/auth/me', { token: user.token }), 403, /suspended/);
  expectError(await api('POST', '/auth/login', { body: { email: 'suspended@kfupm.edu.sa', password: 'Password123' } }), 403, /suspended/);
  expectOk(await api('PUT', `/admin/students/${user.id}`, { token: admin.token, body: { accountStatus: 'active' } }));
  expectOk(await api('GET', '/auth/me', { token: user.token }));
});

// ---------------------------------------------------------------- authorization (50-52)

test('role checks', async () => {
  expectError(await api('GET', '/admin/reports', { token: sara.token }), 403);
  expectError(await api('GET', '/admin/reports', { token: manager.token }), 403);
  expectError(await api('POST', '/admin/categories', { token: sara.token, body: { type: 'major', name: 'X' } }), 403);
  expectError(await api('GET', '/profile', { token: manager.token }), 403);
  expectError(await api('GET', '/connections', { token: admin.token }), 403);
  expectError(await api('POST', '/clubs/proposals', {
    token: manager.token, body: { name: 'New', description: 'Some description', contactEmail: 'a@kfupm.edu.sa' },
  }), 403);
});

test('club ownership checks', async () => {
  const path = `/clubs/${club._id}`;
  expectOk(await api('PUT', path, { token: manager.token, body: { description: 'Updated by its manager' } }));
  expectOk(await api('PUT', path, { token: admin.token, body: { description: 'Updated by an admin' } }));
  expectError(await api('PUT', path, { token: otherManager.token, body: { description: 'Not my club at all' } }), 403);
  expectError(await api('PUT', path, { token: sara.token, body: { description: 'Students cannot edit' } }), 403);
  expectError(await api('GET', `${path}/membership-requests`, { token: otherManager.token }), 403);
  expectError(await api('PUT', `/clubs/${MISSING}`, { token: manager.token, body: { name: 'Ghost' } }), 404);
});

// ---------------------------------------------------------------- profiles and students (53)

test('profile routes', async () => {
  expectError(await api('GET', '/profile', { token: sara.token }), 404);

  expectInvalid(await api('PUT', '/profile', { token: sara.token, body: { courses: 'SWE 363', bio: 5 } }), ['bio', 'courses']);
  expectInvalid(await api('PUT', '/profile', { token: sara.token, body: { bio: 'No major yet' } }), ['major']);

  const created = await api('PUT', '/profile', {
    token: sara.token,
    body: { major: 'Computer Science', courses: ['SWE 363', ' ICS 343 '], interests: ['AI', 'Chess'], hobbies: ['Reading'] },
  });
  assert.equal(created.body.message, 'Profile created successfully');
  assert.deepEqual(expectOk(created, 201).courses, ['SWE 363', 'ICS 343']);

  const updated = await api('PUT', '/profile', { token: sara.token, body: { bio: 'Third year CS student' } });
  assert.equal(updated.body.message, 'Profile updated successfully');
  const profile = expectOk(updated);
  assert.equal(profile.bio, 'Third year CS student');
  assert.equal(profile.major, 'Computer Science', 'fields not sent stay the same');

  expectOk(await api('GET', '/profile', { token: sara.token }));
  assert.equal(expectOk(await api('GET', '/auth/me', { token: sara.token })).profile.major, 'Computer Science');
});

test('student search, recommendations, and profiles', async () => {
  const everyone = expectOk(await api('GET', '/students', { token: sara.token }));
  assert.ok(everyone.every((s) => s.id !== sara.id), 'excludes the signed-in student');
  assert.ok(everyone.every((s) => s.email === undefined), 'emails are not shared');

  const byCourse = expectOk(await api('GET', '/students?course=SWE%20363', { token: sara.token }));
  assert.deepEqual(byCourse.map((s) => s.name), ['Omar Khalid']);
  const byName = expectOk(await api('GET', '/students?search=lina', { token: sara.token }));
  assert.deepEqual(byName.map((s) => s.name), ['Lina Saad']);

  const recommended = expectOk(await api('GET', '/students/recommendations', { token: sara.token }));
  assert.equal(recommended[0].name, 'Omar Khalid');
  assert.equal(recommended[0].score, 3);

  const profile = expectOk(await api('GET', `/students/${omar.id}`, { token: sara.token }));
  assert.equal(profile.profile.major, 'Computer Science');
  expectInvalid(await api('GET', '/students/abc', { token: sara.token }), ['id']);
  expectError(await api('GET', `/students/${manager.id}`, { token: sara.token }), 404);
});

// ---------------------------------------------------------------- categories (54)

test('category routes', async () => {
  const added = expectOk(await api('POST', '/admin/categories', { token: admin.token, body: { type: 'course', name: 'SWE 363' } }), 201);
  expectError(await api('POST', '/admin/categories', { token: admin.token, body: { type: 'course', name: 'SWE 363' } }), 409);
  expectInvalid(await api('POST', '/admin/categories', { token: admin.token, body: { type: 'colour', name: 'Red' } }), ['type']);
  await api('POST', '/admin/categories', { token: admin.token, body: { type: 'major', name: 'Computer Science' } });

  const courses = expectOk(await api('GET', '/categories?type=course'));
  assert.deepEqual(courses.map((c) => c.name), ['SWE 363']);
  expectInvalid(await api('GET', '/categories?type=colour'), ['type']);

  const renamed = expectOk(await api('PUT', `/admin/categories/${added.id}`, { token: admin.token, body: { name: 'SWE 363 Web' } }));
  assert.equal(renamed.name, 'SWE 363 Web');
  expectOk(await api('DELETE', `/admin/categories/${added.id}`, { token: admin.token }));
  expectError(await api('DELETE', `/admin/categories/${added.id}`, { token: admin.token }), 404);
});

// ---------------------------------------------------------------- clubs, memberships, announcements (55)

test('club proposals and approval', async () => {
  expectInvalid(
    await api('POST', '/clubs/proposals', { token: sara.token, body: { name: 'AB', description: 'short', contactEmail: 'nope' } }),
    ['contactEmail', 'description', 'name'],
  );

  const proposal = expectOk(await api('POST', '/clubs/proposals', {
    token: sara.token,
    body: { name: 'Robotics Club', description: 'Building robots together', interests: ['Robotics'], contactEmail: 'robotics@kfupm.edu.sa' },
  }), 201);
  assert.equal(proposal.status, 'pending');

  // pending clubs are hidden from other students but visible to the proposer
  expectError(await api('GET', `/clubs/${proposal.id}`, { token: omar.token }), 404);
  expectOk(await api('GET', `/clubs/${proposal.id}`, { token: sara.token }));
  assert.ok(!expectOk(await api('GET', '/clubs', { token: omar.token })).some((c) => c.id === proposal.id));

  const pending = expectOk(await api('GET', '/admin/club-proposals', { token: admin.token }));
  assert.ok(pending.some((c) => c.id === proposal.id));
  expectOk(await api('PATCH', `/admin/club-proposals/${proposal.id}/approve`, { token: admin.token }));
  expectError(await api('PATCH', `/admin/club-proposals/${proposal.id}/reject`, { token: admin.token }), 409);
  expectError(await api('PATCH', `/admin/club-proposals/${MISSING}/approve`, { token: admin.token }), 404);

  const search = expectOk(await api('GET', '/clubs?search=robot', { token: omar.token }));
  assert.deepEqual(search.map((c) => c.name), ['Robotics Club']);
});

test('memberships and announcements', async () => {
  const path = `/clubs/${club._id}`;
  const request = expectOk(await api('POST', `${path}/membership`, { token: omar.token }), 201);
  expectError(await api('POST', `${path}/membership`, { token: omar.token }), 409);
  expectError(await api('POST', `/clubs/${MISSING}/membership`, { token: omar.token }), 404);

  const requests = expectOk(await api('GET', `${path}/membership-requests`, { token: manager.token }));
  assert.equal(requests[0].user.name, 'Omar Khalid');

  expectError(await api('PATCH', `${path}/membership-requests/${request.id}/approve`, { token: otherManager.token }), 403);
  const approved = expectOk(await api('PATCH', `${path}/membership-requests/${request.id}/approve`, { token: manager.token }));
  assert.equal(approved.status, 'approved');
  expectError(await api('PATCH', `${path}/membership-requests/${request.id}/reject`, { token: manager.token }), 404);

  const members = expectOk(await api('GET', `${path}/members`, { token: sara.token }));
  assert.deepEqual(members.map((m) => m.user.name), ['Omar Khalid']);

  expectError(await api('POST', `${path}/announcements`, { token: sara.token, body: { title: 'Hello', message: 'Hi' } }), 403);
  expectInvalid(await api('POST', `${path}/announcements`, { token: manager.token, body: { title: 'Hi' } }), ['message', 'title']);
  const announcement = expectOk(await api('POST', `${path}/announcements`, {
    token: manager.token, body: { title: 'Kickoff meeting', message: 'See you on Sunday' },
  }), 201);
  assert.equal(announcement.author.name, 'Club Manager');
  assert.equal(expectOk(await api('GET', `${path}/announcements`, { token: sara.token })).length, 1);
});

// ---------------------------------------------------------------- activities and companions (56)

test('activity routes', async () => {
  const create = `/clubs/${club._id}/activities`;
  const body = { title: 'Hackathon', description: 'A weekend of building', dateTime: inAWeek(), location: 'Building 22' };

  expectError(await api('POST', create, { token: sara.token, body }), 403);
  expectError(await api('POST', create, { token: otherManager.token, body }), 403);
  expectInvalid(await api('POST', create, { token: manager.token, body: { ...body, dateTime: '2020-01-01T10:00:00Z' } }), ['dateTime']);

  const activity = expectOk(await api('POST', create, { token: manager.token, body }), 201);
  assert.equal(activity.status, 'active');
  assert.equal(activity.clubId, club._id.toString());
  const path = `/activities/${activity.id}`;

  assert.ok(expectOk(await api('GET', '/activities', { token: sara.token })).some((a) => a.id === activity.id));
  expectOk(await api('GET', path, { token: sara.token }));
  expectError(await api('GET', `/activities/${MISSING}`, { token: sara.token }), 404);

  expectError(await api('PUT', path, { token: otherManager.token, body: { title: 'Renamed' } }), 403);
  assert.equal(expectOk(await api('PUT', path, { token: manager.token, body: { location: 'Building 59' } })).location, 'Building 59');

  // interest is safe to repeat
  expectOk(await api('POST', `${path}/interest`, { token: sara.token }));
  expectOk(await api('POST', `${path}/interest`, { token: sara.token }));
  expectOk(await api('POST', `${path}/interest`, { token: omar.token }));
  expectError(await api('POST', `${path}/interest`, { token: manager.token }), 403);
  // interested includes the signed-in student, so the front end can tell if they already marked interest
  const interested = await api('GET', `${path}/interested`, { token: sara.token });
  assert.deepEqual(Object.keys(interested.body), ['success', 'data']);
  assert.deepEqual(expectOk(interested).map((s) => s.name).sort(), ['Omar Khalid', 'Sara Ahmed']);
  assert.ok(expectOk(interested).every((s) => s.id && s.profile !== undefined && s.email === undefined));
  assert.equal(expectOk(await api('GET', `${path}/interested`, { token: manager.token })).length, 2);
  expectError(await api('GET', `/activities/${MISSING}/interested`, { token: sara.token }), 404);
  expectInvalid(await api('GET', '/activities/abc/interested', { token: sara.token }), ['id']);
  expectError(await api('GET', `${path}/interested`), 401);
  assert.deepEqual(expectOk(await api('GET', `${path}/companions`, { token: sara.token })).map((s) => s.name), ['Omar Khalid']);

  // companion invitations
  expectError(await api('POST', `${path}/companions/${omar.id}/invite`, { token: lina.token }), 400, /interest/);
  expectError(await api('POST', `${path}/companions/${lina.id}/invite`, { token: sara.token }), 404, /not going/);
  const invite = expectOk(await api('POST', `${path}/companions/${omar.id}/invite`, { token: sara.token }), 201);
  assert.equal(invite.type, 'companion');
  assert.equal(invite.title, 'Join me at Hackathon');
  assert.equal(invite.location, 'Building 59');
  assert.equal(invite.sender.name, 'Sara Ahmed');
  expectError(await api('POST', `${path}/companions/${omar.id}/invite`, { token: sara.token }), 409);
  assert.ok(expectOk(await api('GET', '/invitations', { token: omar.token })).some((i) => i.id === invite.id));

  expectOk(await api('PATCH', `${path}/cancel`, { token: manager.token }));
  expectError(await api('PATCH', `${path}/cancel`, { token: manager.token }), 409);
  expectError(await api('PUT', path, { token: manager.token, body: { title: 'Too late' } }), 409);
  expectError(await api('POST', `${path}/interest`, { token: lina.token }), 404);
});

// ---------------------------------------------------------------- connections and messages (57, 58)

test('connections and messages', async () => {
  expectError(await api('POST', `/connections/${sara.id}`, { token: sara.token }), 400);
  expectInvalid(await api('POST', '/connections/abc', { token: sara.token }), ['studentId']);
  expectError(await api('POST', `/connections/${MISSING}`, { token: sara.token }), 404);

  const sent = expectOk(await api('POST', `/connections/${lina.id}`, { token: sara.token }), 201);
  assert.equal(sent.direction, 'outgoing');
  assert.equal(sent.student.name, 'Lina Saad');
  expectError(await api('POST', `/connections/${sara.id}`, { token: lina.token }), 409);

  // messages need an accepted connection
  expectError(await api('POST', `/messages/${lina.id}`, { token: sara.token, body: { content: 'Hi' } }), 403);

  const incoming = expectOk(await api('GET', '/connections/requests', { token: lina.token }));
  assert.equal(incoming[0].student.name, 'Sara Ahmed');
  expectError(await api('PATCH', `/connections/${sent.id}/accept`, { token: sara.token }), 404);
  expectOk(await api('PATCH', `/connections/${sent.id}/accept`, { token: lina.token }));
  assert.equal(expectOk(await api('GET', '/connections', { token: sara.token }))[0].student.name, 'Lina Saad');

  expectInvalid(await api('POST', `/messages/${lina.id}`, { token: sara.token, body: { content: '   ' } }), ['content']);
  expectOk(await api('POST', `/messages/${lina.id}`, { token: sara.token, body: { content: 'Study session tonight?' } }), 201);
  expectOk(await api('POST', `/messages/${sara.id}`, { token: lina.token, body: { content: 'Sure!' } }), 201);
  const thread = expectOk(await api('GET', `/messages/${lina.id}`, { token: sara.token }));
  assert.deepEqual(thread.map((m) => [m.content, m.fromMe]), [['Study session tonight?', true], ['Sure!', false]]);
  expectError(await api('GET', `/messages/${omar.id}`, { token: sara.token }), 403);
});

// ---------------------------------------------------------------- invitations (59)

test('invitation routes', async () => {
  expectInvalid(await api('POST', '/invitations', { token: sara.token, body: { receiverId: omar.id, type: 'event', title: 'Join me' } }), ['activityId']);
  expectInvalid(await api('POST', '/invitations', { token: sara.token, body: { receiverId: omar.id, type: 'party', title: 'Join me' } }), ['type']);
  expectError(await api('POST', '/invitations', {
    token: sara.token, body: { receiverId: omar.id, type: 'club', title: 'Join AI Club', clubId: club._id.toString() },
  }), 403);

  const personal = expectOk(await api('POST', '/invitations', {
    token: sara.token, body: { receiverId: omar.id, type: 'personal', title: 'Study session', dateTime: inAWeek(), location: 'Library' },
  }), 201);
  expectError(await api('POST', '/invitations', {
    token: sara.token, body: { receiverId: omar.id, type: 'personal', title: 'Study session', dateTime: personal.dateTime, location: 'Library' },
  }), 409);
  expectOk(await api('POST', '/invitations', {
    token: manager.token, body: { receiverId: lina.id, type: 'club', title: 'Join AI Club', clubId: club._id.toString() },
  }), 201);

  const received = expectOk(await api('GET', '/invitations', { token: omar.token }));
  assert.ok(received.some((i) => i.sender.name === 'Sara Ahmed'));
  expectError(await api('PATCH', `/invitations/${personal.id}/accept`, { token: sara.token }), 404);
  assert.equal(expectOk(await api('PATCH', `/invitations/${personal.id}/accept`, { token: omar.token })).status, 'accepted');
  expectError(await api('PATCH', `/invitations/${personal.id}/decline`, { token: omar.token }), 404);
});

// ---------------------------------------------------------------- reports and admin (60)

test('reports and moderation', async () => {
  expectError(await api('POST', '/reports', { token: sara.token, body: { targetType: 'user', targetId: sara.id, reason: 'Testing' } }), 400);
  expectInvalid(await api('POST', '/reports', { token: sara.token, body: { targetType: 'post', targetId: omar.id, reason: 'Spam' } }), ['targetType']);
  expectError(await api('POST', '/reports', { token: sara.token, body: { targetType: 'club', targetId: MISSING, reason: 'Spam' } }), 404);

  const report = expectOk(await api('POST', '/reports', {
    token: sara.token, body: { targetType: 'user', targetId: omar.id, reason: 'Spam messages', details: 'Sent the same link many times' },
  }), 201);
  expectOk(await api('POST', '/reports', { token: sara.token, body: { targetType: 'club', targetId: otherClub._id.toString(), reason: 'Fake club' } }), 201);

  const reports = expectOk(await api('GET', '/admin/reports', { token: admin.token }));
  assert.equal(reports.length, 2);
  assert.equal(reports.find((r) => r.id === report.id).reporter.name, 'Sara Ahmed');

  const resolved = expectOk(await api('PATCH', `/admin/reports/${report.id}/resolve`, { token: admin.token, body: { decisionNote: 'Warned the student' } }));
  assert.equal(resolved.status, 'resolved');
  assert.equal(resolved.resolvedBy.name, 'Admin');
  expectError(await api('PATCH', `/admin/reports/${report.id}/dismiss`, { token: admin.token }), 404);
});

test('admin students', async () => {
  const students = expectOk(await api('GET', '/admin/students', { token: admin.token }));
  assert.ok(students.length > 0 && students.every((u) => u.role === 'student'));
  expectInvalid(await api('GET', '/admin/students?status=banned', { token: admin.token }), ['status']);

  const renamed = expectOk(await api('PUT', `/admin/students/${omar.id}`, { token: admin.token, body: { name: 'Omar K. Ali' } }));
  assert.equal(renamed.name, 'Omar K. Ali');
  assert.equal(renamed.accountStatus, 'active', 'fields not sent stay the same');
  expectInvalid(await api('PUT', `/admin/students/${omar.id}`, { token: admin.token, body: { accountStatus: 'banned' } }), ['accountStatus']);
  expectError(await api('PUT', `/admin/students/${manager.id}`, { token: admin.token, body: { name: 'Not a student' } }), 404);

  const temp = await addAccount('Temp', 'temp@kfupm.edu.sa');
  expectOk(await api('DELETE', `/admin/students/${temp.id}`, { token: admin.token }));
  expectError(await api('DELETE', `/admin/students/${temp.id}`, { token: admin.token }), 404);
  expectError(await api('DELETE', `/admin/students/${admin.id}`, { token: admin.token }), 404);
  expectError(await api('GET', '/auth/me', { token: temp.token }), 401);
});

test('admin activities', async () => {
  const activity = expectOk(await api('POST', `/clubs/${otherClub._id}/activities`, {
    token: otherManager.token, body: { title: 'Chess night', description: 'Casual games', dateTime: inAWeek(), location: 'Library' },
  }), 201);
  const path = `/admin/activities/${activity.id}`;

  assert.ok(expectOk(await api('GET', '/admin/activities', { token: admin.token })).some((a) => a.id === activity.id));
  expectError(await api('GET', '/admin/activities', { token: otherManager.token }), 403);

  assert.equal(expectOk(await api('PUT', path, { token: admin.token, body: { title: 'Chess tournament' } })).title, 'Chess tournament');
  expectInvalid(await api('PUT', path, { token: admin.token, body: { dateTime: 'tomorrow' } }), ['dateTime']);

  assert.equal(expectOk(await api('DELETE', path, { token: admin.token })).status, 'removed');
  expectError(await api('DELETE', path, { token: admin.token }), 404);
  expectError(await api('GET', `/activities/${activity.id}`, { token: sara.token }), 404);
  assert.ok(!expectOk(await api('GET', '/admin/activities', { token: admin.token })).some((a) => a.id === activity.id));
});

// ---------------------------------------------------------------- emails (Phase 6)

test('verification and password reset emails', async () => {
  const before = outbox.length;
  const signup = expectOk(await api('POST', '/auth/signup', {
    body: { name: 'Email Tester', email: 'email.tester@kfupm.edu.sa', password: 'Secret123' },
  }), 201);
  const verifyEmail = lastEmailTo('email.tester@kfupm.edu.sa');
  assert.equal(outbox.length, before + 1);
  assert.match(verifyEmail.subject, /verification code/);
  assert.ok(verifyEmail.text.includes(signup.verification.devCode), 'the email has the code');
  assert.ok(verifyEmail.html.includes(signup.verification.devCode));
  assert.match(verifyEmail.text, /expires in 15 minutes/);

  // resend emails a new code, and the emailed code verifies the account
  const resent = expectOk(await api('POST', '/auth/resend-code', { body: { email: 'email.tester@kfupm.edu.sa' } }));
  const code = lastEmailTo('email.tester@kfupm.edu.sa').text.match(/code is (\d{6})/)[1];
  assert.equal(code, resent.verification.devCode);
  expectOk(await api('POST', '/auth/verify', { body: { email: 'email.tester@kfupm.edu.sa', code } }));

  // no email for unknown or already verified addresses
  const count = outbox.length;
  expectOk(await api('POST', '/auth/resend-code', { body: { email: 'email.tester@kfupm.edu.sa' } }));
  expectOk(await api('POST', '/auth/forgot-password', { body: { email: 'nobody@kfupm.edu.sa' } }));
  assert.equal(outbox.length, count);

  // the reset email links to the front end with the email and token, and the link works
  const forgot = expectOk(await api('POST', '/auth/forgot-password', { body: { email: 'email.tester@kfupm.edu.sa' } }));
  const resetEmail = lastEmailTo('email.tester@kfupm.edu.sa');
  assert.match(resetEmail.subject, /Reset your/);
  const link = new URL(resetEmail.text.match(/(http\S+)/)[1]);
  assert.equal(link.origin, 'http://localhost:5173');
  assert.equal(link.searchParams.get('email'), 'email.tester@kfupm.edu.sa');
  assert.equal(link.searchParams.get('token'), forgot.devToken);
  assert.ok(resetEmail.html.includes('href="http://localhost:5173/?email=email.tester%40kfupm.edu.sa&amp;token='));
  expectOk(await api('POST', '/auth/reset-password', {
    body: { email: link.searchParams.get('email'), token: link.searchParams.get('token'), password: 'Changed123' },
  }));
  expectOk(await api('POST', '/auth/login', { body: { email: 'email.tester@kfupm.edu.sa', password: 'Changed123' } }));

  // the link opens the site the request came from, if CORS allows that site
  expectOk(await api('POST', '/auth/forgot-password', { origin: 'http://localhost:5173', body: { email: 'email.tester@kfupm.edu.sa' } }));
  assert.match(lastEmailTo('email.tester@kfupm.edu.sa').text, /http:\/\/localhost:5173\/\?email=/);
  expectOk(await api('POST', '/auth/forgot-password', { origin: 'https://evil.example', body: { email: 'email.tester@kfupm.edu.sa' } }));
  assert.doesNotMatch(lastEmailTo('email.tester@kfupm.edu.sa').text, /evil\.example/);
});

test('email failures', async () => {
  useTransport(failingTransport);
  try {
    // the account is still created, and the student is told to resend
    const signup = await api('POST', '/auth/signup', {
      body: { name: 'Mail Down', email: 'mail.down@kfupm.edu.sa', password: 'Secret123' },
    });
    expectOk(signup, 201);
    assert.match(signup.body.message, /could not send the verification email/);

    expectError(await api('POST', '/auth/resend-code', { body: { email: 'mail.down@kfupm.edu.sa' } }), 500, /could not send the email/);
    await addAccount('Reset Down', 'reset.down@kfupm.edu.sa');
    expectError(await api('POST', '/auth/forgot-password', { body: { email: 'reset.down@kfupm.edu.sa' } }), 500, /could not send the email/);
  } finally {
    useTransport(recordingTransport);
  }

  // once the email service is back, resend works
  expectOk(await api('POST', '/auth/resend-code', { body: { email: 'mail.down@kfupm.edu.sa' } }));
  assert.ok(lastEmailTo('mail.down@kfupm.edu.sa'));
});
