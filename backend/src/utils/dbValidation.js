import mongoose from 'mongoose';

// check if id is valid
function validateId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new Error('Invalid ID');
  }
}

// check if document exists
async function checkExists(Model, id) {
  validateId(id);

  const document = await Model.findById(id).exec();

  if (!document) {
    throw new Error(`${Model.modelName} not found`);
  }

  return document;
}

export { validateId, checkExists };