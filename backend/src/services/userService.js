import User from '../models/User.js';

// create a new user
async function createUser(data) {
  const user = new User({
    name: data.name,
    email: data.email,
    passwordHash: data.passwordHash
  });

  return await user.save();
}

// find user by email
async function findUserByEmail(email) {
  return await User.findOne({
    email: email.toLowerCase().trim()
  }).exec();
}

// find user by id
async function findUserById(id) {
  return await User.findById(id).exec();
}

// verify user
async function verifyUser(id) {
  return await User.findByIdAndUpdate(
    id,
    {
      $set: { isVerified: true },
      $unset: {
        verificationCodeHash: 1,
        verificationExpiresAt: 1
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// update account status
async function updateUserStatus(id, status) {
  return await User.findByIdAndUpdate(
    id,
    { $set: { accountStatus: status } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// delete user account
async function deleteUser(id) {
  return await User.findByIdAndDelete(id).exec();
}

export {
  createUser,
  findUserByEmail,
  findUserById,
  verifyUser,
  updateUserStatus,
  deleteUser
};