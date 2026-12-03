import mongoose from 'mongoose';

// announcement schema
const announcementSchema = new mongoose.Schema({
  clubId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Club',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: { createdAt: true, updatedAt: false } });

// create announcement model
const Announcement = mongoose.model('Announcement', announcementSchema);

export default Announcement;