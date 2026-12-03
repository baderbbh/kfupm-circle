import Announcement from '../models/Announcement.js';

// get club announcements
async function getAnnouncements(clubId) {
  return await Announcement.find({
    clubId: clubId
  }).sort({ createdAt: -1 }).exec();
}

// create announcement
async function createAnnouncement(clubId, authorId, data) {
  const announcement = new Announcement({
    clubId: clubId,
    authorId: authorId,
    title: data.title,
    message: data.message
  });

  return await announcement.save();
}

export {
  getAnnouncements,
  createAnnouncement
};