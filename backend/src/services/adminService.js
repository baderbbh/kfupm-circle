import User from '../models/User.js';
import Club from '../models/Club.js';
import Activity from '../models/Activity.js';

// Admin page queries that the other services do not provide.

// list student accounts, optionally filtered by status (active or suspended)
async function getStudents(status) {
  const query = { role: 'student' };

  if (status) {
    query.accountStatus = status;
  }

  return await User.find(query).sort({ createdAt: -1 }).exec();
}

// get one student account
async function getStudentAccount(id) {
  return await User.findOne({ _id: id, role: 'student' }).exec();
}

// correct a student's name or account status
async function updateStudentAccount(id, data) {
  return await User.findOneAndUpdate(
    { _id: id, role: 'student' },
    { $set: { name: data.name, accountStatus: data.accountStatus } },
    { returnDocument: 'after', runValidators: true },
  ).exec();
}

// list club proposals waiting for approval
async function getPendingClubs() {
  return await Club.find({ status: 'pending' }).sort({ createdAt: 1 }).exec();
}

// list activities that students can still see or that were cancelled
async function getAllActivities() {
  return await Activity.find({ status: { $ne: 'removed' } }).sort({ dateTime: 1 }).exec();
}

// remove an activity from student views
async function removeActivity(id) {
  return await Activity.findOneAndUpdate(
    { _id: id, status: { $ne: 'removed' } },
    { $set: { status: 'removed' } },
    { returnDocument: 'after', runValidators: true },
  ).exec();
}

export {
  getStudents,
  getStudentAccount,
  updateStudentAccount,
  getPendingClubs,
  getAllActivities,
  removeActivity,
};
