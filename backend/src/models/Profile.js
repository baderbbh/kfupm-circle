import mongoose from 'mongoose';

// profile schema
const profileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  major: {
    type: String,
    required: true
  },
  courses: [String],
  interests: [String],
  hobbies: [String],
  preferredActivities: [String],
  bio: String
}, { timestamps: true }); // adds createdAt and updatedAt

// create profile model
const Profile = mongoose.model('Profile', profileSchema);

export default Profile;