import mongoose from 'mongoose';

// membership schema
const membershipSchema = new mongoose.Schema({
  clubId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Club',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  }
}, { timestamps: true }); // adds createdAt and updatedAt

// prevent duplicate memberships
membershipSchema.index({ clubId: 1, userId: 1 }, { unique: true });

// create membership model
const Membership = mongoose.model('Membership', membershipSchema);

export default Membership;