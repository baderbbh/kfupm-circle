import Category from '../models/Category.js';

// list categories, optionally of one type (major, course, or interest)
async function getCategories(type) {
  const filter = type ? { type } : {};
  return await Category.find(filter).sort({ type: 1, name: 1 }).exec();
}

// get category by id
async function getCategoryById(id) {
  return await Category.findById(id).exec();
}

// create category (the unique index rejects duplicates)
async function createCategory(data) {
  const category = new Category({ type: data.type, name: data.name });
  return await category.save();
}

// rename category
async function updateCategory(id, data) {
  return await Category.findByIdAndUpdate(
    id,
    { $set: { name: data.name } },
    { returnDocument: 'after', runValidators: true },
  ).exec();
}

// delete category
async function deleteCategory(id) {
  return await Category.findByIdAndDelete(id).exec();
}

export { getCategories, getCategoryById, createCategory, updateCategory, deleteCategory };
