import mongoose from 'mongoose';

// connection schema
const connectionSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  }
}, { timestamps: true }); // adds createdAt and updatedAt

// prevent duplicate requests
connectionSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });

// create connection model
const Connection = mongoose.model('Connection', connectionSchema);

export default Connection;