import mongoose from 'mongoose';

// message schema
const messageSchema = new mongoose.Schema({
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
  content: {
    type: String,
    required: true
  }
}, { timestamps: { createdAt: true, updatedAt: false } });

// create message model
const Message = mongoose.model('Message', messageSchema);

export default Message;