import mongoose from 'mongoose';

// activity schema
const activitySchema = new mongoose.Schema({
  clubId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Club',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  dateTime: {
    type: Date,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'removed'],
    default: 'active'
  }
}, { timestamps: true }); // adds createdAt and updatedAt

// create activity model
const Activity = mongoose.model('Activity', activitySchema);

export default Activity;