import User from '../models/User.js';
import Club from '../models/Club.js';

// Lists the admin pages need that the other services do not provide.

// list user accounts, optionally filtered by role and status
async function getUsers(filters = {}) {
  const query = {};

  if (filters.role) {
    query.role = filters.role;
  }

  if (filters.status) {
    query.accountStatus = filters.status;
  }

  return await User.find(query).sort({ createdAt: -1 }).exec();
}

// list club proposals waiting for approval
async function getPendingClubs() {
  return await Club.find({ status: 'pending' }).sort({ createdAt: 1 }).exec();
}

export { getUsers, getPendingClubs };
