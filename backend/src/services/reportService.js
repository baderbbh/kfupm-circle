import Report from '../models/Report.js';

// create a report
async function createReport(reporterId, data) {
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