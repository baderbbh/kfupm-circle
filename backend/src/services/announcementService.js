import Announcement from '../models/Announcement.js';
import Club from '../models/Club.js';
import User from '../models/User.js';
import { checkExists } from '../utils/dbValidation.js';

// get club announcements
async function getAnnouncements(clubId) {
  await checkExists(Club, clubId);

  return await Announcement.find({
    clubId: clubId
  }).sort({ createdAt: -1 }).exec();
}

// create announcement
async function createAnnouncement(clubId, authorId, data) {
  await checkExists(Club, clubId);
  await checkExists(User, authorId);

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