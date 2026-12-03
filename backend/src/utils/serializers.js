// Shape documents before sending them, so private fields (email
// verification data, account flags) never reach other users.

// Any other document (club, activity, invitation, ...): plain object with
// "id" instead of "_id" and without the internal "__v" field.
export function toItem(doc) {
  if (!doc) {
    return null;
  }
  const { _id, __v, ...rest } = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return { id: _id.toString(), ...rest };
}

// The signed-in user's own account
export function toAccount(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
  };
}

// Another user, as shown on Discover, connections, and member lists
export function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    role: user.role,
  };
}

// Profile fields shown to other students
export function toProfile(profile) {
  if (!profile) {
    return null;
  }
  return {
    major: profile.major,
    courses: profile.courses,
    interests: profile.interests,
    hobbies: profile.hobbies,
    preferredActivities: profile.preferredActivities,
    bio: profile.bio,
    updatedAt: profile.updatedAt,
  };
}

// { user, profile } pairs returned by the profile and activity services
export function toStudent({ user, profile, score }) {
  const student = { ...toPublicUser(user), profile: toProfile(profile) };
  if (score !== undefined) {
    student.score = score;
  }
  return student;
}

// Account details shown to admins
export function toAdminUser(user) {
  return { ...toAccount(user), updatedAt: user.updatedAt };
}
