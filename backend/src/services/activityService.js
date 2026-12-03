import Activity from '../models/Activity.js';

// get all active activities
async function getActivities() {
  return await Activity.find({
    status: 'active'
  }).sort({ dateTime: 1 }).exec();
}

// get activity by id
async function getActivityById(id) {
  return await Activity.findById(id).exec();
}

// create activity
async function createActivity(clubId, data) {
  const activity = new Activity({
    clubId: clubId,
    title: data.title,
    description: data.description,
    dateTime: data.dateTime,
    location: data.location
  });

  return await activity.save();
}

// update activity
async function updateActivity(id, data) {
  return await Activity.findByIdAndUpdate(
    id,
    {
      $set: {
        title: data.title,
        description: data.description,
        dateTime: data.dateTime,
        location: data.location
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// cancel activity
async function cancelActivity(id) {
  return await Activity.findOneAndUpdate(
    { _id: id, status: 'active' },
    { $set: { status: 'cancelled' } },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

export {
  getActivities,
  getActivityById,
  createActivity,
  updateActivity,
  cancelActivity
};