import mongoose from 'mongoose';
import env from './env.js';

async function connectDB() {
  await mongoose.connect(env.mongoUri, {
    dbName: 'kfupmCircle'
  });

  console.log('MongoDB connected successfully');
}

export default connectDB;