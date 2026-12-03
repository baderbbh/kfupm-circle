import Profile from '../models/Profile.js';

// get user profile
async function getProfile(userId) {
  return await Profile.findOne({ userId: userId }).exec();
}

// create profile
async function createProfile(userId, data) {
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

export {
  getProfile,
  createProfile,
  updateProfile
};