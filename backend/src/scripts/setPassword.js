// Gives an existing account a password and makes it active and verified,
// so seeded manager and admin accounts can sign in for testing.
//
//   npm run set-password -- clubmanager@kfupm.edu.sa Manager123
//
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import { hashPassword } from '../utils/password.js';
import { findUserByEmail, verifyUser, updateUserStatus } from '../services/userService.js';
import { setPasswordHash } from '../services/authService.js';

const [email, password] = process.argv.slice(2);

if (!email || !password || password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
  console.error('Usage: npm run set-password -- <email> <password>');
  console.error('The password needs 8+ characters with a letter and a number.');
  process.exit(1);
}

await connectDB();

try {
  const user = await findUserByEmail(email);
  if (!user) {
    console.error(`No account found for ${email}. Run node src/seeds/seed.js first, or sign up.`);
    process.exitCode = 1;
  } else {
    await setPasswordHash(user._id, await hashPassword(password));
    await verifyUser(user._id);
    await updateUserStatus(user._id, 'active');
    console.log(`Password set for ${user.email} (${user.role}). The account is active and verified.`);
  }
} finally {
  await mongoose.disconnect();
}
