import Report from '../models/Report.js';
import User from '../models/User.js';
import Club from '../models/Club.js';
import Activity from '../models/Activity.js';
import { checkExists } from '../utils/dbValidation.js';

// create a report
async function createReport(reporterId, data) {
  await checkExists(User, reporterId);

  // check what is being reported
  if (data.targetType === 'user') {
    await checkExists(User, data.targetId);
  } else if (data.targetType === 'club') {
    await checkExists(Club, data.targetId);
  } else if (data.targetType === 'activity') {
    await checkExists(Activity, data.targetId);
  } else {
    throw new Error('Invalid report target type');
  }

  const report = new Report({
    reporterId: reporterId,
    targetType: data.targetType,
    targetId: data.targetId,
    reason: data.reason,
    details: data.details
  });

  return await report.save();
}

// get all reports
async function getReports() {
  return await Report.find().sort({ createdAt: -1 }).exec();
}

// resolve report
async function resolveReport(id, adminId, decisionNote) {
  return await Report.findOneAndUpdate(
    { _id: id, status: 'pending' },
    {
      $set: {
        status: 'resolved',
        resolvedBy: adminId,
        decisionNote: decisionNote
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

// dismiss report
async function dismissReport(id, adminId, decisionNote) {
  return await Report.findOneAndUpdate(
    { _id: id, status: 'pending' },
    {
      $set: {
        status: 'dismissed',
        resolvedBy: adminId,
        decisionNote: decisionNote
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).exec();
}

export {
  createReport,
  getReports,
  resolveReport,
  dismissReport
};