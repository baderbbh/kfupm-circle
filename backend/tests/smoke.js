// End-to-end check of every API route against a running server and the real
// database. Start the server first (npm run dev), then in another terminal:
//
//   npm run smoke
//
// Optional settings (environment variables):
//   API_URL                          default http://localhost:5001/api
//   ADMIN_EMAIL, ADMIN_PASSWORD      also test the admin routes and delete the test accounts afterwards
//   MANAGER_EMAIL, MANAGER_PASSWORD  also test the club manager routes
//
// The server must not run with NODE_ENV=production, because the test reads
// the verification codes and reset tokens from the responses.
// It creates two "Smoke Test" students and a few records linked to them.

const API = process.env.API_URL || `http://localhost:${process.env.PORT || 5001}/api`;
let failures = 0;

async function call(method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => null) };
}

// Runs one request and checks its status code and response format.
async function step(name, expected, method, path, options) {
  const res = await call(method, path, options);
  const formatOk = res.body && res.body.success === (expected < 400)
    && (expected < 400 ? 'data' in res.body : typeof res.body.message === 'string');
  if (res.status === expected && formatOk) {
    console.log(`  ok    ${res.status} ${method} ${path}  ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL  ${res.status} ${method} ${path}  ${name} (expected ${expected}): ${res.body?.message}`);
  }
  return res.body?.data;
}

async function newStudent(label) {
  const email = `smoke.${label}.${Date.now()}@kfupm.edu.sa`;
  const password = 'Smoke12345';
  const signup = await step(`sign up ${label}`, 201, 'POST', '/auth/signup', { body: { name: `Smoke Test ${label}`, email, password } });
  const code = signup?.verification?.devCode;
  if (!code) {
    throw new Error('No verification code in the sign-up response. Is the server running with NODE_ENV=production?');
  }
  await step(`login before verifying ${label}`, 403, 'POST', '/auth/login', { body: { email, password } });
  await step(`verify ${label}`, 200, 'POST', '/auth/verify', { body: { email, code } });
  const login = await step(`login ${label}`, 200, 'POST', '/auth/login', { body: { email, password } });
  return { token: login?.token, id: login?.user?.id, email, password };
}

async function signIn(label, email, password) {
  const data = await step(`login ${label}`, 200, 'POST', '/auth/login', { body: { email, password } });
  return { token: data?.token, id: data?.user?.id };
}

const inAWeek = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

console.log(`Testing ${API}\n`);
await step('health check', 200, 'GET', '/health');

console.log('\nAuth');
const a = await newStudent('A');
const b = await newStudent('B');
await step('wrong password', 401, 'POST', '/auth/login', { body: { email: a.email, password: 'Wrong12345' } });
await step('invalid sign-up', 400, 'POST', '/auth/signup', { body: { name: 'X', email: 'x@gmail.com', password: '123' } });
await step('duplicate sign-up', 409, 'POST', '/auth/signup', { body: { name: 'Again', email: a.email, password: a.password } });
await step('me without token', 401, 'GET', '/auth/me');
await step('me with bad token', 401, 'GET', '/auth/me', { token: 'bad-token' });
await step('me', 200, 'GET', '/auth/me', { token: a.token });
await step('student on admin route', 403, 'GET', '/admin/reports', { token: a.token });
const spare = await signIn('A second session', a.email, a.password);
await step('logout', 200, 'POST', '/auth/logout', { token: spare.token });
await step('token after logout', 401, 'GET', '/auth/me', { token: spare.token });

console.log('\nPassword reset');
const forgot = await step('forgot password', 200, 'POST', '/auth/forgot-password', { body: { email: b.email } });
await step('reset with wrong token', 400, 'POST', '/auth/reset-password', { body: { email: b.email, token: 'a'.repeat(64), password: 'Smoke67890' } });
await step('reset password', 200, 'POST', '/auth/reset-password', { body: { email: b.email, token: forgot?.devToken, password: 'Smoke67890' } });
await step('old password rejected', 401, 'POST', '/auth/login', { body: { email: b.email, password: b.password } });
await step('new password works', 200, 'POST', '/auth/login', { body: { email: b.email, password: 'Smoke67890' } });

console.log('\nProfiles and students');
await step('profile before setup', 404, 'GET', '/profile', { token: a.token });
await step('profile without major', 400, 'PUT', '/profile', { token: a.token, body: { bio: 'No major' } });
const profile = { major: 'Computer Science', courses: ['SWE 363', 'ICS 343'], interests: ['AI', 'Chess'] };
await step('create profile A', 201, 'PUT', '/profile', { token: a.token, body: profile });
await step('create profile B', 201, 'PUT', '/profile', { token: b.token, body: { ...profile, courses: ['SWE 363'] } });
await step('update profile', 200, 'PUT', '/profile', { token: a.token, body: { bio: 'Smoke test account' } });
await step('my profile', 200, 'GET', '/profile', { token: a.token });
await step('search students', 200, 'GET', '/students?course=SWE%20363', { token: a.token });
await step('recommendations', 200, 'GET', '/students/recommendations', { token: a.token });
await step('student profile', 200, 'GET', `/students/${b.id}`, { token: a.token });
await step('invalid student id', 400, 'GET', '/students/abc', { token: a.token });

console.log('\nCategories');
await step('list categories', 200, 'GET', '/categories');
await step('list courses', 200, 'GET', '/categories?type=course');
await step('student adds category', 403, 'POST', '/admin/categories', { token: a.token, body: { type: 'course', name: 'X' } });

console.log('\nClubs');
const clubs = (await step('list clubs', 200, 'GET', '/clubs', { token: a.token })) || [];
const proposal = await step('propose club', 201, 'POST', '/clubs/proposals', {
  token: a.token,
  body: { name: `Smoke Test Club ${Date.now()}`, description: 'Created by the smoke test', contactEmail: a.email },
});
await step('pending club hidden from others', 404, 'GET', `/clubs/${proposal?.id}`, { token: b.token });
if (clubs[0]) {
  await step('club details', 200, 'GET', `/clubs/${clubs[0].id}`, { token: a.token });
  await step('club members', 200, 'GET', `/clubs/${clubs[0].id}/members`, { token: a.token });
  await step('club announcements', 200, 'GET', `/clubs/${clubs[0].id}/announcements`, { token: a.token });
  await step('student edits club', 403, 'PUT', `/clubs/${clubs[0].id}`, { token: a.token, body: { name: 'Nope' } });
}

console.log('\nActivities and companions');
const activities = (await step('list activities', 200, 'GET', '/activities', { token: a.token })) || [];
if (activities[0]) {
  const path = `/activities/${activities[0].id}`;
  await step('activity details', 200, 'GET', path, { token: a.token });
  await step('mark interest A', 200, 'POST', `${path}/interest`, { token: a.token });
  await step('mark interest B', 200, 'POST', `${path}/interest`, { token: b.token });
  await step('interested students', 200, 'GET', `${path}/interested`, { token: a.token });
  await step('companions', 200, 'GET', `${path}/companions`, { token: a.token });
  await step('invite companion', 201, 'POST', `${path}/companions/${b.id}/invite`, { token: a.token });
}

console.log('\nConnections and messages');
const request = await step('send request', 201, 'POST', `/connections/${b.id}`, { token: a.token });
await step('duplicate request', 409, 'POST', `/connections/${a.id}`, { token: b.token });
await step('message before connecting', 403, 'POST', `/messages/${b.id}`, { token: a.token, body: { content: 'Hi' } });
await step('incoming requests', 200, 'GET', '/connections/requests', { token: b.token });
await step('sender cannot accept', 404, 'PATCH', `/connections/${request?.id}/accept`, { token: a.token });
await step('accept request', 200, 'PATCH', `/connections/${request?.id}/accept`, { token: b.token });
await step('list connections', 200, 'GET', '/connections', { token: a.token });
await step('send message', 201, 'POST', `/messages/${b.id}`, { token: a.token, body: { content: 'Hello from the smoke test' } });
await step('reply', 201, 'POST', `/messages/${a.id}`, { token: b.token, body: { content: 'Hello back' } });
await step('conversation', 200, 'GET', `/messages/${b.id}`, { token: a.token });

console.log('\nInvitations');
const invitation = await step('send invitation', 201, 'POST', '/invitations', {
  token: a.token, body: { receiverId: b.id, type: 'personal', title: 'Smoke test study session', dateTime: inAWeek, location: 'Library' },
});
await step('event invitation without activity', 400, 'POST', '/invitations', {
  token: a.token, body: { receiverId: b.id, type: 'event', title: 'Missing activity' },
});
await step('received invitations', 200, 'GET', '/invitations', { token: b.token });
await step('accept invitation', 200, 'PATCH', `/invitations/${invitation?.id}/accept`, { token: b.token });

console.log('\nReports');
await step('report yourself', 400, 'POST', '/reports', { token: a.token, body: { targetType: 'user', targetId: a.id, reason: 'Test' } });
const report = await step('report a student', 201, 'POST', '/reports', {
  token: a.token, body: { targetType: 'user', targetId: b.id, reason: 'Smoke test report' },
});

if (process.env.MANAGER_EMAIL && process.env.MANAGER_PASSWORD) {
  console.log('\nClub manager');
  const manager = await signIn('manager', process.env.MANAGER_EMAIL, process.env.MANAGER_PASSWORD);
  const mine = clubs.find((club) => club.managerId === manager.id);
  if (!mine) {
    console.log('  skipped: this manager has no approved club');
  } else {
    const path = `/clubs/${mine.id}`;
    const join = await step('student requests membership', 201, 'POST', `${path}/membership`, { token: a.token });
    await step('membership requests', 200, 'GET', `${path}/membership-requests`, { token: manager.token });
    await step('reject request', 200, 'PATCH', `${path}/membership-requests/${join?.id}/reject`, { token: manager.token });
    await step('publish announcement', 201, 'POST', `${path}/announcements`, {
      token: manager.token, body: { title: 'Smoke test announcement', message: 'Created by the smoke test' },
    });
    const activity = await step('create activity', 201, 'POST', `${path}/activities`, {
      token: manager.token,
      body: { title: 'Smoke test activity', description: 'Created by the smoke test', dateTime: inAWeek, location: 'Online' },
    });
    await step('edit activity', 200, 'PUT', `/activities/${activity?.id}`, { token: manager.token, body: { location: 'Building 22' } });
    await step('cancel activity', 200, 'PATCH', `/activities/${activity?.id}/cancel`, { token: manager.token });
  }
}

if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  console.log('\nAdmin');
  const admin = await signIn('admin', process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  await step('club proposals', 200, 'GET', '/admin/club-proposals', { token: admin.token });
  await step('reject smoke test club', 200, 'PATCH', `/admin/club-proposals/${proposal?.id}/reject`, { token: admin.token });
  await step('reports', 200, 'GET', '/admin/reports', { token: admin.token });
  await step('dismiss report', 200, 'PATCH', `/admin/reports/${report?.id}/dismiss`, {
    token: admin.token, body: { decisionNote: 'Smoke test' },
  });
  await step('activities', 200, 'GET', '/admin/activities', { token: admin.token });
  await step('students', 200, 'GET', '/admin/students', { token: admin.token });
  await step('suspend student', 200, 'PUT', `/admin/students/${b.id}`, { token: admin.token, body: { accountStatus: 'suspended' } });
  await step('suspended student is blocked', 403, 'GET', '/auth/me', { token: b.token });
  await step('delete test student A', 200, 'DELETE', `/admin/students/${a.id}`, { token: admin.token });
  await step('delete test student B', 200, 'DELETE', `/admin/students/${b.id}`, { token: admin.token });
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exitCode = failures ? 1 : 0;
