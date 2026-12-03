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

async function api(method, path, { token, body, raw } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  return { status: response.status, body: await response.json() };
}

function expectError(res, status, code) {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.success, false);
  if (code) assert.equal(res.body.error.code, code);
}

function expectOk(res, status = 200) {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.equal(res.body.success, true);
  return res.body.data;
}

const fields = (res) => res.body.error.details.map((d) => d.field);

async function addAccount(name, email, role = 'student', extra = {}) {
  const user = await insert(models.User, {
    name, email, role, isVerified: true, passwordHash: await hashPassword('Password123'), ...extra,
  });
  return { user, id: user._id.toString(), token: signToken(user) };
}

const inAWeek = () => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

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

// ---------------------------------------------------------------- general

test('health check and unknown routes', async () => {
  expectOk(await api('GET', '/health'));
  expectError(await api('GET', '/nope'), 404, 'NOT_FOUND');
  expectError(await api('POST', '/auth/login', { raw: '{bad json' }), 400, 'BAD_REQUEST');
});

// ---------------------------------------------------------------- auth (44-49)

test('signup validates input and rejects duplicates', async () => {
  const bad = await api('POST', '/auth/signup', { body: { name: 'A', email: 'x@gmail.com', password: 'short' } });
  expectError(bad, 400, 'VALIDATION_ERROR');
  assert.deepEqual(fields(bad).sort(), ['email', 'name', 'password']);

  const noNumber = await api('POST', '/auth/signup', { body: { name: 'Ali', email: 'ali@kfupm.edu.sa', password: 'onlyletters' } });
  expectError(noNumber, 400, 'VALIDATION_ERROR');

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
  }), 409, 'CONFLICT');
});

test('email verification, login, me, and logout', async () => {
  const signup = expectOk(await api('POST', '/auth/signup', {
    body: { name: 'Noura Faisal', email: 'noura@kfupm.edu.sa', password: 'Secret123' },
  }), 201);

  // cannot sign in before verifying
  expectError(await api('POST', '/auth/login', { body: { email: 'noura@kfupm.edu.sa', password: 'Secret123' } }), 403, 'EMAIL_NOT_VERIFIED');

  // wrong and malformed codes
  const wrongCode = signup.verification.devCode === '000000' ? '111111' : '000000';
  expectError(await api('POST', '/auth/verify-email', { body: { email: 'noura@kfupm.edu.sa', code: wrongCode } }), 400, 'INVALID_CODE');
  expectError(await api('POST', '/auth/verify-email', { body: { email: 'noura@kfupm.edu.sa', code: '12ab' } }), 400, 'VALIDATION_ERROR');
  expectError(await api('POST', '/auth/verify-email', { body: { email: 'nobody@kfupm.edu.sa', code: '123456' } }), 400, 'INVALID_CODE');

  // expired code
  const record = [...store.get('User').values()].find((u) => u.email === 'noura@kfupm.edu.sa');
  record.verificationExpiresAt = new Date(Date.now() - 1000);
  expectError(await api('POST', '/auth/verify-email', { body: { email: 'noura@kfupm.edu.sa', code: signup.verification.devCode } }), 400, 'CODE_EXPIRED');

  // resend gives a new code; unknown emails get the same reply without a code
  const resent = expectOk(await api('POST', '/auth/resend-code', { body: { email: 'noura@kfupm.edu.sa' } }));
  assert.match(resent.verification.devCode, /^[0-9]{6}$/);
  assert.equal(expectOk(await api('POST', '/auth/resend-code', { body: { email: 'nobody@kfupm.edu.sa' } })), null);

  const verified = expectOk(await api('POST', '/auth/verify-email', {
    body: { email: 'noura@kfupm.edu.sa', code: resent.verification.devCode },
  }));
  assert.equal(verified.user.isVerified, true);
  assert.ok(verified.token);
  expectError(await api('POST', '/auth/verify-email', {
    body: { email: 'noura@kfupm.edu.sa', code: resent.verification.devCode },
  }), 409, 'CONFLICT');

  // login
  expectError(await api('POST', '/auth/login', { body: { email: 'noura@kfupm.edu.sa', password: 'Wrong1234' } }), 401, 'INVALID_CREDENTIALS');
  expectError(await api('POST', '/auth/login', { body: { email: 'ghost@kfupm.edu.sa', password: 'Secret123' } }), 401, 'INVALID_CREDENTIALS');
  expectError(await api('POST', '/auth/login', { body: { email: 'noura@kfupm.edu.sa' } }), 400, 'VALIDATION_ERROR');
  const login = expectOk(await api('POST', '/auth/login', { body: { email: 'NOURA@kfupm.edu.sa', password: 'Secret123' } }));
  assert.equal(login.hasProfile, false);

  const me = expectOk(await api('GET', '/auth/me', { token: login.token }));
  assert.equal(me.user.email, 'noura@kfupm.edu.sa');
  assert.equal(me.profile, null);

  // logout revokes this token only
  expectOk(await api('POST', '/auth/logout', { token: login.token }));
  expectError(await api('GET', '/auth/me', { token: login.token }), 401, 'UNAUTHORIZED');
  expectOk(await api('GET', '/auth/me', { token: verified.token }));
});

test('authentication failures', async () => {
  expectError(await api('GET', '/auth/me'), 401, 'UNAUTHORIZED');
  expectError(await api('GET', '/auth/me', { token: 'not-a-token' }), 401, 'UNAUTHORIZED');

  const forged = jwt.sign({ sub: sara.id, role: 'admin' }, 'wrong-secret', { jwtid: 'x' });
  expectError(await api('GET', '/admin/users', { token: forged }), 401, 'UNAUTHORIZED');

  const expired = jwt.sign({ sub: sara.id, role: 'student' }, 'test-secret', { expiresIn: -10, jwtid: 'y' });
  const res = await api('GET', '/auth/me', { token: expired });
  expectError(res, 401, 'UNAUTHORIZED');
  assert.match(res.body.message, /expired/);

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
  expectOk(await api('PATCH', `/admin/users/${user.id}/status`, { token: admin.token, body: { status: 'suspended' } }));
  expectError(await api('GET', '/auth/me', { token: user.token }), 403, 'ACCOUNT_SUSPENDED');
  expectError(await api('POST', '/auth/login', { body: { email: 'suspended@kfupm.edu.sa', password: 'Password123' } }), 403, 'ACCOUNT_SUSPENDED');
  expectOk(await api('PATCH', `/admin/users/${user.id}/status`, { token: admin.token, body: { status: 'active' } }));
  expectOk(await api('GET', '/auth/me', { token: user.token }));
});

// ---------------------------------------------------------------- authorization (50-52)

test('role checks', async () => {
  expectError(await api('GET', '/admin/reports', { token: sara.token }), 403, 'FORBIDDEN');
  expectError(await api('GET', '/admin/reports', { token: manager.token }), 403, 'FORBIDDEN');
  expectError(await api('POST', '/categories', { token: sara.token, body: { type: 'major', name: 'X' } }), 403, 'FORBIDDEN');
  expectError(await api('GET', '/profile', { token: manager.token }), 403, 'FORBIDDEN');
  expectError(await api('GET', '/connections', { token: admin.token }), 403, 'FORBIDDEN');
  expectError(await api('POST', '/clubs', {
    token: manager.token, body: { name: 'New', description: 'Some description', contactEmail: 'a@kfupm.edu.sa' },
  }), 403, 'FORBIDDEN');
});

test('club ownership checks', async () => {
  const path = `/clubs/${club._id}`;
  expectOk(await api('PATCH', path, { token: manager.token, body: { description: 'Updated by its manager' } }));
  expectOk(await api('PATCH', path, { token: admin.token, body: { description: 'Updated by an admin' } }));
  expectError(await api('PATCH', path, { token: otherManager.token, body: { description: 'Not my club at all' } }), 403);
  expectError(await api('PATCH', path, { token: sara.token, body: { description: 'Students cannot edit' } }), 403);
  expectError(await api('GET', `${path}/requests`, { token: otherManager.token }), 403);
  expectError(await api('PATCH', '/clubs/64b000000000000000000000', { token: manager.token, body: { name: 'Ghost' } }), 404);
});

// ---------------------------------------------------------------- profiles and students (53)

test('profile routes', async () => {
  expectError(await api('GET', '/profile', { token: sara.token }), 404, 'NOT_FOUND');
  expectError(await api('PATCH', '/profile', { token: sara.token, body: { bio: 'hi' } }), 404);

  const bad = await api('POST', '/profile', { token: sara.token, body: { courses: 'SWE 363', bio: 5 } });
  expectError(bad, 400, 'VALIDATION_ERROR');
  assert.deepEqual(fields(bad).sort(), ['bio', 'courses', 'major']);

  const created = expectOk(await api('POST', '/profile', {
    token: sara.token,
    body: { major: 'Computer Science', courses: ['SWE 363', ' ICS 343 '], interests: ['AI', 'Chess'], hobbies: ['Reading'] },
  }), 201);
  assert.deepEqual(created.courses, ['SWE 363', 'ICS 343']);

  expectError(await api('POST', '/profile', { token: sara.token, body: { major: 'Physics' } }), 409, 'CONFLICT');

  const updated = expectOk(await api('PATCH', '/profile', { token: sara.token, body: { bio: 'Third year CS student' } }));
  assert.equal(updated.bio, 'Third year CS student');
  assert.equal(updated.major, 'Computer Science', 'fields not sent stay the same');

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
  expectError(await api('GET', '/students/abc', { token: sara.token }), 400, 'VALIDATION_ERROR');
  expectError(await api('GET', `/students/${manager.id}`, { token: sara.token }), 404);
});

// ---------------------------------------------------------------- categories (54)

test('category routes', async () => {
  const added = expectOk(await api('POST', '/categories', { token: admin.token, body: { type: 'course', name: 'SWE 363' } }), 201);
  expectError(await api('POST', '/categories', { token: admin.token, body: { type: 'course', name: 'SWE 363' } }), 409, 'CONFLICT');
  expectError(await api('POST', '/categories', { token: admin.token, body: { type: 'colour', name: 'Red' } }), 400, 'VALIDATION_ERROR');
  await api('POST', '/categories', { token: admin.token, body: { type: 'major', name: 'Computer Science' } });

  const courses = expectOk(await api('GET', '/categories?type=course'));
  assert.deepEqual(courses.map((c) => c.name), ['SWE 363']);
  expectError(await api('GET', '/categories?type=colour'), 400);

  const renamed = expectOk(await api('PATCH', `/categories/${added.id}`, { token: admin.token, body: { name: 'SWE 363 Web' } }));
  assert.equal(renamed.name, 'SWE 363 Web');
  expectOk(await api('DELETE', `/categories/${added.id}`, { token: admin.token }));
  expectError(await api('DELETE', `/categories/${added.id}`, { token: admin.token }), 404);
});

// ---------------------------------------------------------------- clubs, memberships, announcements (55)

test('club proposals and approval', async () => {
  const bad = await api('POST', '/clubs', { token: sara.token, body: { name: 'AB', description: 'short', contactEmail: 'nope' } });
  expectError(bad, 400, 'VALIDATION_ERROR');
  assert.deepEqual(fields(bad).sort(), ['contactEmail', 'description', 'name']);

  const proposal = expectOk(await api('POST', '/clubs', {
    token: sara.token,
    body: { name: 'Robotics Club', description: 'Building robots together', interests: ['Robotics'], contactEmail: 'robotics@kfupm.edu.sa' },
  }), 201);
  assert.equal(proposal.status, 'pending');

  // pending clubs are hidden from other students but visible to the proposer
  expectError(await api('GET', `/clubs/${proposal.id}`, { token: omar.token }), 404);
  expectOk(await api('GET', `/clubs/${proposal.id}`, { token: sara.token }));
  assert.ok(!expectOk(await api('GET', '/clubs', { token: omar.token })).some((c) => c.id === proposal.id));

  const pending = expectOk(await api('GET', '/admin/clubs/pending', { token: admin.token }));
  assert.ok(pending.some((c) => c.id === proposal.id));
  expectOk(await api('PATCH', `/admin/clubs/${proposal.id}/approve`, { token: admin.token }));
  expectError(await api('PATCH', `/admin/clubs/${proposal.id}/reject`, { token: admin.token }), 409, 'CONFLICT');
  expectError(await api('PATCH', '/admin/clubs/64b000000000000000000000/approve', { token: admin.token }), 404);

  const search = expectOk(await api('GET', '/clubs?search=robot', { token: omar.token }));
  assert.deepEqual(search.map((c) => c.name), ['Robotics Club']);
});

test('memberships and announcements', async () => {
  const path = `/clubs/${club._id}`;
  const request = expectOk(await api('POST', `${path}/membership`, { token: omar.token }), 201);
  expectError(await api('POST', `${path}/membership`, { token: omar.token }), 409, 'CONFLICT');
  expectError(await api('POST', '/clubs/64b000000000000000000000/membership', { token: omar.token }), 404);

  const requests = expectOk(await api('GET', `${path}/requests`, { token: manager.token }));
  assert.equal(requests[0].user.name, 'Omar Khalid');

  expectError(await api('PATCH', `${path}/requests/${request.id}/approve`, { token: otherManager.token }), 403);
  const approved = expectOk(await api('PATCH', `${path}/requests/${request.id}/approve`, { token: manager.token }));
  assert.equal(approved.status, 'approved');
  expectError(await api('PATCH', `${path}/requests/${request.id}/reject`, { token: manager.token }), 404);

  const members = expectOk(await api('GET', `${path}/members`, { token: sara.token }));
  assert.deepEqual(members.map((m) => m.user.name), ['Omar Khalid']);

  expectError(await api('POST', `${path}/announcements`, { token: sara.token, body: { title: 'Hello', message: 'Hi' } }), 403);
  expectError(await api('POST', `${path}/announcements`, { token: manager.token, body: { title: 'Hi' } }), 400, 'VALIDATION_ERROR');
  const announcement = expectOk(await api('POST', `${path}/announcements`, {
    token: manager.token, body: { title: 'Kickoff meeting', message: 'See you on Sunday' },
  }), 201);
  assert.equal(announcement.author.name, 'Club Manager');
  assert.equal(expectOk(await api('GET', `${path}/announcements`, { token: sara.token })).length, 1);
});

// ---------------------------------------------------------------- activities (56)

test('activity routes', async () => {
  const body = { clubId: club._id.toString(), title: 'Hackathon', description: 'A weekend of building', dateTime: inAWeek(), location: 'Building 22' };

  expectError(await api('POST', '/activities', { token: sara.token, body }), 403);
  expectError(await api('POST', '/activities', { token: otherManager.token, body }), 403);
  const past = await api('POST', '/activities', { token: manager.token, body: { ...body, dateTime: '2020-01-01T10:00:00Z' } });
  expectError(past, 400, 'VALIDATION_ERROR');
  assert.deepEqual(fields(past), ['dateTime']);

  const activity = expectOk(await api('POST', '/activities', { token: manager.token, body }), 201);
  assert.equal(activity.status, 'active');
  const path = `/activities/${activity.id}`;

  assert.ok(expectOk(await api('GET', '/activities', { token: sara.token })).some((a) => a.id === activity.id));
  expectOk(await api('GET', path, { token: sara.token }));
  expectError(await api('GET', '/activities/64b000000000000000000000', { token: sara.token }), 404);

  expectError(await api('PATCH', path, { token: otherManager.token, body: { title: 'Renamed' } }), 403);
  assert.equal(expectOk(await api('PATCH', path, { token: manager.token, body: { location: 'Building 59' } })).location, 'Building 59');

  // interest is safe to repeat
  expectOk(await api('POST', `${path}/interest`, { token: sara.token }));
  expectOk(await api('POST', `${path}/interest`, { token: sara.token }));
  expectOk(await api('POST', `${path}/interest`, { token: omar.token }));
  expectError(await api('POST', `${path}/interest`, { token: manager.token }), 403);
  assert.equal(expectOk(await api('GET', `${path}/interested`, { token: manager.token })).length, 2);
  assert.deepEqual(expectOk(await api('GET', `${path}/companions`, { token: sara.token })).map((s) => s.name), ['Omar Khalid']);

  expectOk(await api('PATCH', `${path}/cancel`, { token: manager.token }));
  expectError(await api('PATCH', `${path}/cancel`, { token: manager.token }), 409);
  expectError(await api('PATCH', path, { token: manager.token, body: { title: 'Too late' } }), 409);
  expectError(await api('POST', `${path}/interest`, { token: lina.token }), 404);
});

// ---------------------------------------------------------------- connections and messages (57, 58)

test('connections and messages', async () => {
  expectError(await api('POST', '/connections', { token: sara.token, body: { receiverId: sara.id } }), 400);
  expectError(await api('POST', '/connections', { token: sara.token, body: { receiverId: 'abc' } }), 400, 'VALIDATION_ERROR');
  expectError(await api('POST', '/connections', { token: sara.token, body: { receiverId: '64b000000000000000000000' } }), 404);

  const sent = expectOk(await api('POST', '/connections', { token: sara.token, body: { receiverId: lina.id } }), 201);
  assert.equal(sent.direction, 'outgoing');
  assert.equal(sent.student.name, 'Lina Saad');
  expectError(await api('POST', '/connections', { token: lina.token, body: { receiverId: sara.id } }), 409, 'CONFLICT');

  // messages need an accepted connection
  expectError(await api('POST', `/messages/${lina.id}`, { token: sara.token, body: { content: 'Hi' } }), 403);

  const incoming = expectOk(await api('GET', '/connections/requests', { token: lina.token }));
  assert.equal(incoming[0].student.name, 'Sara Ahmed');
  expectError(await api('PATCH', `/connections/${sent.id}/accept`, { token: sara.token }), 404, 'NOT_FOUND');
  expectOk(await api('PATCH', `/connections/${sent.id}/accept`, { token: lina.token }));
  assert.equal(expectOk(await api('GET', '/connections', { token: sara.token }))[0].student.name, 'Lina Saad');

  expectError(await api('POST', `/messages/${lina.id}`, { token: sara.token, body: { content: '   ' } }), 400, 'VALIDATION_ERROR');
  expectOk(await api('POST', `/messages/${lina.id}`, { token: sara.token, body: { content: 'Study session tonight?' } }), 201);
  expectOk(await api('POST', `/messages/${sara.id}`, { token: lina.token, body: { content: 'Sure!' } }), 201);
  const thread = expectOk(await api('GET', `/messages/${lina.id}`, { token: sara.token }));
  assert.deepEqual(thread.map((m) => [m.content, m.fromMe]), [['Study session tonight?', true], ['Sure!', false]]);
  expectError(await api('GET', `/messages/${omar.id}`, { token: sara.token }), 403);
});

// ---------------------------------------------------------------- invitations (59)

test('invitation routes', async () => {
  expectError(await api('POST', '/invitations', { token: sara.token, body: { receiverId: omar.id, type: 'event', title: 'Join me' } }), 400, 'VALIDATION_ERROR');
  expectError(await api('POST', '/invitations', { token: sara.token, body: { receiverId: omar.id, type: 'party', title: 'Join me' } }), 400, 'VALIDATION_ERROR');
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
  assert.equal(received[0].sender.name, 'Sara Ahmed');
  expectError(await api('PATCH', `/invitations/${personal.id}/accept`, { token: sara.token }), 404);
  assert.equal(expectOk(await api('PATCH', `/invitations/${personal.id}/accept`, { token: omar.token })).status, 'accepted');
  expectError(await api('PATCH', `/invitations/${personal.id}/decline`, { token: omar.token }), 404);
});

// ---------------------------------------------------------------- reports and moderation (60)

test('reports and moderation', async () => {
  expectError(await api('POST', '/reports', { token: sara.token, body: { targetType: 'user', targetId: sara.id, reason: 'Testing' } }), 400);
  expectError(await api('POST', '/reports', { token: sara.token, body: { targetType: 'post', targetId: omar.id, reason: 'Spam' } }), 400, 'VALIDATION_ERROR');
  expectError(await api('POST', '/reports', { token: sara.token, body: { targetType: 'club', targetId: '64b000000000000000000000', reason: 'Spam' } }), 404);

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

test('admin account management', async () => {
  const students = expectOk(await api('GET', '/admin/users?role=student', { token: admin.token }));
  assert.ok(students.every((u) => u.role === 'student'));
  expectError(await api('GET', '/admin/users?role=teacher', { token: admin.token }), 400, 'VALIDATION_ERROR');

  expectError(await api('PATCH', `/admin/users/${admin.id}/status`, { token: admin.token, body: { status: 'suspended' } }), 400);
  expectError(await api('PATCH', `/admin/users/${omar.id}/status`, { token: admin.token, body: { status: 'banned' } }), 400, 'VALIDATION_ERROR');
  expectError(await api('DELETE', `/admin/users/${admin.id}`, { token: admin.token }), 400);

  const temp = await addAccount('Temp', 'temp@kfupm.edu.sa');
  expectOk(await api('DELETE', `/admin/users/${temp.id}`, { token: admin.token }));
  expectError(await api('DELETE', `/admin/users/${temp.id}`, { token: admin.token }), 404);
  expectError(await api('GET', '/auth/me', { token: temp.token }), 401);
});
