import Profile from '../models/Profile.js';
import User from '../models/User.js';
import { checkExists } from '../utils/dbValidation.js';

// get user profile
async function getProfile(userId) {
  return await Profile.findOne({ userId: userId }).exec();
}

// create profile
async function createProfile(userId, data) {
  await checkExists(User, userId);

  const profile = new Profile({
    userId: userId,
    major: data.major,
    courses: data.courses,
    interests: data.interests,
    hobbies: data.hobbies,
    preferredActivities: data.preferredActivities,
    bio: data.bio
  });

  return await profile.save();
}

// update profile
async function updateProfile(userId, data) {
  await checkExists(User, userId);

  return await Profile.findOneAndUpdate(
    { userId: userId },
    {
      $set: {
        major: data.major,
        courses: data.courses,
        interests: data.interests,
        hobbies: data.hobbies,
        preferredActivities: data.preferredActivities,
        bio: data.bio
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// get student by id
async function getStudentById(id) {
  const user = await User.findOne({
    _id: id,
    role: 'student',
    accountStatus: 'active'
  }).exec();

  if (!user) {
    return null;
  }

  const profile = await Profile.findOne({
    userId: id
  }).exec();

  return { user, profile };
}

// search students
async function searchStudents(filters = {}) {
  const query = {};

  if (filters.major) {
    query.major = filters.major;
  }

  if (filters.course) {
    query.courses = filters.course;
  }

  if (filters.interest) {
    query.interests = filters.interest;
  }

  const profiles = await Profile.find(query).exec();
  const students = [];

  for (const profile of profiles) {
    const user = await User.findOne({
      _id: profile.userId,
      role: 'student',
      accountStatus: 'active'
    }).exec();

    if (user) {
      students.push({ user, profile });
    }
  }

  return students;
}

// recommend similar students
async function getRecommendations(userId) {
  const profile = await getProfile(userId);

  if (!profile) {
    return [];
  }

  const students = await searchStudents();
  const recommendations = [];

  for (const student of students) {

    // skip current student
    if (student.user._id.toString() === userId.toString()) {
      continue;
    }

    let score = 0;

    // matching major
    if (student.profile.major === profile.major) {
      score++;
    }

    // matching courses
    for (const course of student.profile.courses) {
      if (profile.courses.includes(course)) {
        score++;
      }
    }

    // matching interests
    for (const interest of student.profile.interests) {
      if (profile.interests.includes(interest)) {
        score++;
      }
    }

    if (score > 0) {
      recommendations.push({
        ...student,
        score: score
      });
    }
  }

  // sort by highest score
  recommendations.sort((a, b) => b.score - a.score);

  return recommendations;
}

export {
  getProfile,
  createProfile,
  updateProfile,
  getStudentById,
  searchStudents,
  getRecommendations
};