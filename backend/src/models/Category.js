import mongoose from 'mongoose';

// category schema
const categorySchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['major', 'course', 'interest'],
    required: true
  },
  name: {
    type: String,
    required: true
  }
});

// prevent duplicate categories
categorySchema.index({ type: 1, name: 1 }, { unique: true });

// create category model
const Category = mongoose.model('Category', categorySchema);

export default Category;