import Activity from '../models/Activity.js';
import EventInterest from '../models/EventInterest.js';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import Club from '../models/Club.js';
import { checkExists } from '../utils/dbValidation.js';

// get all active activities
async function getActivities() {
  return await Activity.find({
    status: 'active'
  }).sort({ dateTime: 1 }).exec();
}

// get activity by id
async function getActivityById(id) {
  return await Activity.findById(id).exec();
}

// create activity
async function createActivity(clubId, data) {
  await checkExists(Club, clubId);

  const activity = new Activity({
    clubId: clubId,
    title: data.title,
    description: data.description,
    dateTime: data.dateTime,
    location: data.location
  });

  return await activity.save();
}

// update activity
async function updateActivity(id, data) {
  return await Activity.findByIdAndUpdate(
    id,
    {
      $set: {
        title: data.title,
        description: data.description,
        dateTime: data.dateTime,
        location: data.location
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// cancel activity
async function cancelActivity(id) {
  return await Activity.findOneAndUpdate(
    { _id: id, status: 'active' },
    { $set: { status: 'cancelled' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// mark student as interested
async function markEventInterest(activityId, userId) {
  await checkExists(User, userId);

  const activity = await Activity.findOne({
    _id: activityId,
    status: 'active'
  }).exec();

  if (!activity) {
    throw new Error('Activity not found');
  }

  return await EventInterest.findOneAndUpdate(
    { activityId: activityId, userId: userId },
    {
      $setOnInsert: {
        activityId: activityId,
        userId: userId
      }
    },
    {
      upsert: true,
      returnDocument: 'after',
      runValidators: true
    }
  ).exec();
}

// get students interested in an activity
async function getInterestedStudents(activityId) {
  await checkExists(Activity, activityId);

  const interests = await EventInterest.find({
    activityId: activityId
  }).exec();

  const students = [];

  for (const interest of interests) {
    const user = await User.findOne({
      _id: interest.userId,
      role: 'student',
      accountStatus: 'active'
    }).exec();

    if (user) {
      const profile = await Profile.findOne({
        userId: user._id
      }).exec();

      students.push({ user, profile });
    }
  }

  return students;
}

// find companions for an activity
async function findCompanions(activityId, userId) {
  await checkExists(User, userId);

  const students = await getInterestedStudents(activityId);

  // exclude current student
  return students.filter(student =>
    student.user._id.toString() !== userId.toString()
  );
}

export {
  getActivities,
  getActivityById,
  createActivity,
  updateActivity,
  cancelActivity,
  markEventInterest,
  getInterestedStudents,
  findCompanions
};