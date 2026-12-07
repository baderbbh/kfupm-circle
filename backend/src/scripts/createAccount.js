// Creates an admin or club manager account that can sign in right away
// (verified and active). If the email already has an account, it gets the
// new role and password instead, and keeps everything else.
// A manager can also be put in charge of an existing club by name.
//
//   npm run create-account -- admin <email> <password> "<name>"
//   npm run create-account -- manager <email> <password> "<name>" ["<club name>"]
//
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Club from '../models/Club.js';
import { hashPassword } from '../utils/password.js';
import { createUser, findUserByEmail, verifyUser, updateUserStatus } from '../services/userService.js';
import { setPasswordHash } from '../services/authService.js';

const [role, rawEmail, password, name, clubName] = process.argv.slice(2);
const email = (rawEmail || '').trim().toLowerCase();

function usage(problem) {
  if (problem) console.error(problem);
  console.error('Usage: npm run create-account -- <admin|manager> <email> <password> "<name>" ["<club name>"]');
  process.exit(1);
}

if (!['admin', 'manager'].includes(role)) usage('The role must be admin or manager.');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) usage('Enter a valid email.');
if (!password || password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
  usage('The password needs 8+ characters with a letter and a number.');
}
if (clubName && role !== 'manager') usage('Only a manager can be put in charge of a club.');

await connectDB();

try {
  let user = await findUserByEmail(email);
  const created = !user;

  if (created) {
    if (!name || name.trim().length < 2) {
      throw new Error('A name is needed for a new account, e.g. "Sara Mansour".');
    }
    user = await createUser({ name: name.trim(), email, passwordHash: await hashPassword(password) });
  } else {
    await setPasswordHash(user._id, await hashPassword(password));
  }

  const update = { role };
  if (!created && name && name.trim().length >= 2) update.name = name.trim();
  await User.updateOne({ _id: user._id }, { $set: update }, { runValidators: true });
  await verifyUser(user._id);
  await updateUserStatus(user._id, 'active');

  if (clubName) {
    const club = await Club.findOne({ name: new RegExp(`^${clubName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    if (!club) {
      throw new Error(`No club named "${clubName}". The account was saved, but no club was assigned.`);
    }
    await Club.updateOne({ _id: club._id }, { $set: { managerId: user._id } });
    console.log(`${email} now manages ${club.name}.`);
  }

  console.log(`${created ? 'Created' : 'Updated'} ${role} account ${email}. It is verified and active, so it can sign in now.`);

  if (role === 'manager') {
    const clubs = await Club.find({ managerId: user._id }).select('name status').lean();
    if (clubs.length) {
      console.log(`Clubs this manager runs: ${clubs.map((c) => `${c.name} (${c.status})`).join(', ')}`);
    } else {
      console.log('This manager does not run any club yet. Add a club name at the end of the command to assign one.');
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
