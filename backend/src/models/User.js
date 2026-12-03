import mongoose from 'mongoose';

// user schema
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  passwordHash: {
    type: String,
    required: true,
    select: false
  },
  role: {
    type: String,
    enum: ['student', 'manager', 'admin'],
    default: 'student'
  },
  isVerified: {
    type: Boolean,
    default: false
  },

  // email verification
  verificationCodeHash: {
    type: String,
    select: false
  },
  verificationExpiresAt: Date,

  // password reset
  passwordResetCodeHash: {
    type: String,
    select: false
  },
  passwordResetExpiresAt: Date,

  accountStatus: {
    type: String,
    enum: ['active', 'suspended'],
    default: 'active'
  }
}, { timestamps: true }); // adds createdAt and updatedAt

// create user model
const User = mongoose.model('User', userSchema);

export default User;