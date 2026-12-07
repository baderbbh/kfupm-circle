
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import Club from '../models/Club.js';
import {
  hashPassword,
  verifyPassword
} from '../utils/password.js';

const accounts = [
  {
    name: 'Demo Student',
    email: 'demo-student@kfupm.edu.sa',
    password: process.env.DEMO_STUDENT_PASSWORD,
    role: 'student'
  },
  {
    name: 'Demo Club Manager',
    email: 'demo-manager@kfupm.edu.sa',
    password: process.env.DEMO_MANAGER_PASSWORD,
    role: 'manager'
  },
  {
    name: 'Demo Administrator',
    email: 'demo-admin@kfupm.edu.sa',
    password: process.env.DEMO_ADMIN_PASSWORD,
    role: 'admin'
  }
];

function validatePasswords() {
  for (const account of accounts) {
    const password = account.password;

    if (
      !password ||
      password.length < 12 ||
      Buffer.byteLength(password, 'utf8') > 72 ||
      !/[a-zA-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      throw new Error(
        `Invalid demo password for ${account.role}.`
      );
    }
  }

  const passwords = accounts.map(account => account.password);

  if (new Set(passwords).size !== accounts.length) {
    throw new Error('Use a different password for each account.');
  }
}

async function checkExistingAccounts() {
  for (const account of accounts) {
    const existing = await User.findOne({
      email: account.email
    }).select('+passwordHash');

    if (!existing) continue;

    const matches =
      existing.name === account.name &&
      existing.role === account.role &&
      existing.isVerified &&
      existing.accountStatus === 'active' &&
      await verifyPassword(
        account.password,
        existing.passwordHash
      );

    if (!matches) {
      throw new Error(
        `Account conflict: ${account.email}. No existing account will be overwritten.`
      );
    }
  }
}

async function createAccount(account) {
  const existing = await User.findOne({
    email: account.email
  });

  if (existing) {
    console.log(`Already exists: ${account.email}`);
    return existing;
  }

  const user = await User.create({
    name: account.name,
    email: account.email,
    passwordHash: await hashPassword(account.password),
    role: account.role,
    isVerified: true,
    accountStatus: 'active'
  });

  console.log(`Created: ${account.email}`);

  return user;
}

async function createStudentProfile(student) {
  await Profile.updateOne(
    { userId: student._id },
    {
      $setOnInsert: {
        userId: student._id,
        major: 'Software Engineering',
        courses: ['SWE 363', 'SWE 387'],
        interests: ['Web development', 'AI'],
        hobbies: ['Football'],
        preferredActivities: [
          'Workshops',
          'Study sessions'
        ],
        bio: 'Demo student account for KFUPM Circle.'
      }
    },
    {
      upsert: true,
      runValidators: true,
      timestamps: false
    }
  );

  console.log('Student profile is ready.');
}

async function createDemoClub(manager) {
  const existing = await Club.findOne({
    name: 'Demo Community'
  });

  if (existing) {
    if (
      !existing.managerId ||
      String(existing.managerId) !== String(manager._id) ||
      existing.status !== 'approved'
    ) {
      throw new Error('Demo club conflict. Existing club was not changed.');
    }

    console.log('Demo Community already exists.');
    return;
  }

  await Club.create({
    name: 'Demo Community',
    description: 'A demo community for testing KFUPM Circle.',
    interests: ['Web development', 'AI'],
    contactEmail: manager.email,
    managerId: manager._id,
    createdBy: manager._id,
    status: 'approved'
  });

  console.log('Demo Community created.');
}

async function main() {
  validatePasswords();

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing.');
  }

  await connectDB();

  await User.init();
  await Profile.init();

  await checkExistingAccounts();

  const student = await createAccount(accounts[0]);
  const manager = await createAccount(accounts[1]);

  await createAccount(accounts[2]);

  await createStudentProfile(student);
  await createDemoClub(manager);

  console.log('\nAll three demo accounts are ready.');
  console.log('Student: demo-student@kfupm.edu.sa');
  console.log('Manager: demo-manager@kfupm.edu.sa');
  console.log('Admin: demo-admin@kfupm.edu.sa');
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
