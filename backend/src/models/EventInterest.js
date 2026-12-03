import mongoose from 'mongoose';

// event interest schema
const eventInterestSchema = new mongoose.Schema({
  activityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Activity',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: { createdAt: true, updatedAt: false } });

// prevent duplicate interests
eventInterestSchema.index({ activityId: 1, userId: 1 }, { unique: true });

// create event interest model
const EventInterest = mongoose.model('EventInterest', eventInterestSchema);

export default EventInterest;