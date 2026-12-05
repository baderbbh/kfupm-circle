// In-memory stand-in for the service layer, used only by the API tests so
// they can run without MongoDB. Each function follows the behavior of the
// real service with the same name (same arguments, return values, and error
// messages) and stores real Mongoose documents, so schema validation and
// document shapes match production.
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Profile from '../src/models/Profile.js';
import Category from '../src/models/Category.js';
import Club from '../src/models/Club.js';
import Membership from '../src/models/Membership.js';
import Announcement from '../src/models/Announcement.js';
import Activity from '../src/models/Activity.js';
import EventInterest from '../src/models/EventInterest.js';
import Connection from '../src/models/Connection.js';
import Message from '../src/models/Message.js';
import Invitation from '../src/models/Invitation.js';
import Report from '../src/models/Report.js';

const MODELS = [User, Profile, Category, Club, Membership, Announcement, Activity,
  EventInterest, Connection, Message, Invitation, Report];

export const store = new Map(MODELS.map((Model) => [Model.modelName, new Map()]));

export function resetStore() {
  for (const table of store.values()) {
    table.clear();
  }
}

const same = (a, b) => a?.toString() === b?.toString();

// Deep copy that keeps ObjectIds and Dates intact
const { BSON } = mongoose.mongo;
const copy = (raw) => BSON.deserialize(BSON.serialize(raw));
const table = (Model) => store.get(Model.modelName);

// Returns a fresh document for a stored record; populate() reads from the store.
function out(Model, raw) {
  if (!raw) {
    return null;
  }
  const doc = Model.hydrate(copy(raw));
  doc.populate = async ({ path }) => {
    const ref = Model.schema.path(path)?.options?.ref;
    const target = ref && table(mongoose.model(ref)).get(doc.get(path)?.toString());
    if (target) {
      doc.set(path, mongoose.model(ref).hydrate(copy(target)));
    }
    return doc;
  };
  return doc;
}

function duplicate(fields) {
  const error = new Error('E11000 duplicate key error');
  error.code = 11000;
  error.keyValue = fields;
  return error;
}

function checkUnique(Model, raw) {
  const uniques = { User: [['email']], Profile: [['userId']], Category: [['type', 'name']],
    Membership: [['clubId', 'userId']], EventInterest: [['activityId', 'userId']],
    Connection: [['senderId', 'receiverId']] }[Model.modelName] || [];
  for (const fields of uniques) {
    for (const other of table(Model).values()) {
      if (!same(other._id, raw._id) && fields.every((f) => same(other[f], raw[f]))) {
        throw duplicate(Object.fromEntries(fields.map((f) => [f, raw[f]])));
      }
    }
  }
}

export async function insert(Model, data) {
  const doc = new Model(data);
  await doc.validate();
  const raw = doc.toObject({ depopulate: true });
  const now = new Date();
  if (Model.schema.path('createdAt')) raw.createdAt = now;
  if (Model.schema.path('updatedAt')) raw.updatedAt = now;
  checkUnique(Model, raw);
  table(Model).set(raw._id.toString(), raw);
  return out(Model, raw);
}

async function update(Model, raw, changes) {
  if (!raw) {
    return null;
  }
  const next = { ...raw };
  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) next[key] = value; // Mongoose drops undefined keys
  }
  const doc = new Model(next);
  await doc.validate();
  if (Model.schema.path('updatedAt')) next.updatedAt = new Date();
  checkUnique(Model, next);
  const saved = { ...doc.toObject({ depopulate: true }), createdAt: raw.createdAt, updatedAt: next.updatedAt };
  table(Model).set(raw._id.toString(), saved);
  return out(Model, saved);
}

const all = (Model) => [...table(Model).values()];
const byId = (Model, id) => (mongoose.isObjectIdOrHexString(id) ? table(Model).get(id.toString()) : undefined);
const findOne = (Model, pred) => all(Model).find(pred);

function checkExists(Model, id) {
  if (!mongoose.isObjectIdOrHexString(id)) throw new Error('Invalid ID');
  const raw = byId(Model, id);
  if (!raw) throw new Error(`${Model.modelName} not found`);
  return out(Model, raw);
}

const byNewest = (a, b) => b.createdAt - a.createdAt;

// userService.js
export const userService = {
  createUser: async (data) => insert(User, { name: data.name, email: data.email, passwordHash: data.passwordHash }),
  findUserByEmail: async (email) => out(User, findOne(User, (u) => u.email === email.toLowerCase().trim())),
  findUserById: async (id) => out(User, byId(User, id)),
  verifyUser: async (id) => update(User, byId(User, id), { isVerified: true, verificationCodeHash: null, verificationExpiresAt: null }),
  updateUserStatus: async (id, status) => update(User, byId(User, id), { accountStatus: status }),
  deleteUser: async (id) => {
    const raw = byId(User, id);
    if (raw) table(User).delete(raw._id.toString());
    return out(User, raw);
  },
};

// authService.js
export const authService = {
  findUserWithSecrets: async (email) => out(User, findOne(User, (u) => u.email === email.toLowerCase().trim())),
  setVerificationCode: async (id, codeHash, expiresAt) =>
    update(User, byId(User, id), { verificationCodeHash: codeHash, verificationExpiresAt: expiresAt }),
  setPasswordResetCode: async (id, codeHash, expiresAt) =>
    update(User, byId(User, id), { passwordResetCodeHash: codeHash, passwordResetExpiresAt: expiresAt }),
  setPasswordHash: async (id, passwordHash) =>
    update(User, byId(User, id), { passwordHash, passwordResetCodeHash: null, passwordResetExpiresAt: null }),
};

// profileService.js
function activeStudent(id) {
  return findOne(User, (u) => same(u._id, id) && u.role === 'student' && u.accountStatus === 'active');
}

async function searchStudents(filters = {}) {
  return all(Profile)
    .filter((p) => (!filters.major || p.major === filters.major)
      && (!filters.course || p.courses.includes(filters.course))
      && (!filters.interest || p.interests.includes(filters.interest)))
    .map((p) => ({ user: out(User, activeStudent(p.userId)), profile: out(Profile, p) }))
    .filter((s) => s.user);
}

export const profileService = {
  getProfile: async (userId) => out(Profile, findOne(Profile, (p) => same(p.userId, userId))),
  createProfile: async (userId, data) => {
    checkExists(User, userId);
    return insert(Profile, { userId, ...data });
  },
  updateProfile: async (userId, data) => {
    checkExists(User, userId);
    return update(Profile, findOne(Profile, (p) => same(p.userId, userId)), data);
  },
  getStudentById: async (id) => {
    const user = activeStudent(id);
    return user ? { user: out(User, user), profile: out(Profile, findOne(Profile, (p) => same(p.userId, id))) } : null;
  },
  searchStudents,
  getRecommendations: async (userId) => {
    const mine = findOne(Profile, (p) => same(p.userId, userId));
    if (!mine) return [];
    return (await searchStudents())
      .filter((s) => !same(s.user._id, userId))
      .map((s) => {
        let score = s.profile.major === mine.major ? 1 : 0;
        score += s.profile.courses.filter((c) => mine.courses.includes(c)).length;
        score += s.profile.interests.filter((i) => mine.interests.includes(i)).length;
        return { ...s, score };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score);
  },
};

// categoryService.js
export const categoryService = {
  getCategories: async (type) => all(Category).filter((c) => !type || c.type === type).map((c) => out(Category, c)),
  getCategoryById: async (id) => out(Category, byId(Category, id)),
  createCategory: async (data) => insert(Category, { type: data.type, name: data.name }),
  updateCategory: async (id, data) => update(Category, byId(Category, id), { name: data.name }),
  deleteCategory: async (id) => {
    const raw = byId(Category, id);
    if (raw) table(Category).delete(raw._id.toString());
    return out(Category, raw);
  },
};

// clubService.js
export const clubService = {
  getClubs: async () => all(Club).filter((c) => c.status === 'approved').map((c) => out(Club, c)),
  getClubById: async (id) => out(Club, byId(Club, id)),
  createClubProposal: async (userId, data) => {
    checkExists(User, userId);
    return insert(Club, { ...data, createdBy: userId });
  },
  updateClub: async (id, data) => update(Club, byId(Club, id), {
    name: data.name, description: data.description, interests: data.interests, contactEmail: data.contactEmail,
  }),
  approveClub: async (id) => update(Club, findOne(Club, (c) => same(c._id, id) && c.status === 'pending'), { status: 'approved' }),
  rejectClub: async (id) => update(Club, findOne(Club, (c) => same(c._id, id) && c.status === 'pending'), { status: 'rejected' }),
};

// membershipService.js
export const membershipService = {
  requestMembership: async (clubId, userId) => {
    checkExists(User, userId);
    if (!findOne(Club, (c) => same(c._id, clubId) && c.status === 'approved')) throw new Error('Club not found');
    if (findOne(Membership, (m) => same(m.clubId, clubId) && same(m.userId, userId))) throw new Error('Membership already exists');
    return insert(Membership, { clubId, userId });
  },
  getMembershipRequests: async (clubId) => {
    checkExists(Club, clubId);
    return all(Membership).filter((m) => same(m.clubId, clubId) && m.status === 'pending').map((m) => out(Membership, m));
  },
  approveMembership: async (clubId, id) => update(Membership,
    findOne(Membership, (m) => same(m._id, id) && same(m.clubId, clubId) && m.status === 'pending'), { status: 'approved' }),
  rejectMembership: async (clubId, id) => update(Membership,
    findOne(Membership, (m) => same(m._id, id) && same(m.clubId, clubId) && m.status === 'pending'), { status: 'rejected' }),
  getClubMembers: async (clubId) => {
    checkExists(Club, clubId);
    return all(Membership).filter((m) => same(m.clubId, clubId) && m.status === 'approved').map((m) => out(Membership, m));
  },
};

// announcementService.js
export const announcementService = {
  getAnnouncements: async (clubId) => {
    checkExists(Club, clubId);
    return all(Announcement).filter((a) => same(a.clubId, clubId)).sort(byNewest).map((a) => out(Announcement, a));
  },
  createAnnouncement: async (clubId, authorId, data) => {
    checkExists(Club, clubId);
    checkExists(User, authorId);
    return insert(Announcement, { clubId, authorId, title: data.title, message: data.message });
  },
};

// activityService.js
async function getInterestedStudents(activityId) {
  checkExists(Activity, activityId);
  return all(EventInterest)
    .filter((i) => same(i.activityId, activityId))
    .map((i) => activeStudent(i.userId))
    .filter(Boolean)
    .map((u) => ({ user: out(User, u), profile: out(Profile, findOne(Profile, (p) => same(p.userId, u._id))) }));
}

export const activityService = {
  getActivities: async () => all(Activity).filter((a) => a.status === 'active').sort((a, b) => a.dateTime - b.dateTime).map((a) => out(Activity, a)),
  getActivityById: async (id) => out(Activity, byId(Activity, id)),
  createActivity: async (clubId, data) => {
    checkExists(Club, clubId);
    return insert(Activity, { clubId, title: data.title, description: data.description, dateTime: data.dateTime, location: data.location });
  },
  updateActivity: async (id, data) => update(Activity, byId(Activity, id), {
    title: data.title, description: data.description, dateTime: data.dateTime, location: data.location,
  }),
  cancelActivity: async (id) => update(Activity, findOne(Activity, (a) => same(a._id, id) && a.status === 'active'), { status: 'cancelled' }),
  markEventInterest: async (activityId, userId) => {
    checkExists(User, userId);
    if (!findOne(Activity, (a) => same(a._id, activityId) && a.status === 'active')) throw new Error('Activity not found');
    const existing = findOne(EventInterest, (i) => same(i.activityId, activityId) && same(i.userId, userId));
    return existing ? out(EventInterest, existing) : insert(EventInterest, { activityId, userId });
  },
  getInterestedStudents,
  findCompanions: async (activityId, userId) => {
    checkExists(User, userId);
    return (await getInterestedStudents(activityId)).filter((s) => !same(s.user._id, userId));
  },
};

// connectionService.js
export const connectionService = {
  sendConnectionRequest: async (senderId, receiverId) => {
    checkExists(User, senderId);
    checkExists(User, receiverId);
    if (same(senderId, receiverId)) throw new Error('Cannot connect with yourself');
    if (findOne(Connection, (c) => (same(c.senderId, senderId) && same(c.receiverId, receiverId))
      || (same(c.senderId, receiverId) && same(c.receiverId, senderId)))) throw new Error('Connection already exists');
    return insert(Connection, { senderId, receiverId });
  },
  getConnections: async (userId) => all(Connection)
    .filter((c) => (same(c.senderId, userId) || same(c.receiverId, userId)) && c.status === 'accepted').map((c) => out(Connection, c)),
  getConnectionRequests: async (userId) => all(Connection)
    .filter((c) => same(c.receiverId, userId) && c.status === 'pending').map((c) => out(Connection, c)),
  acceptConnection: async (id, userId) => update(Connection,
    findOne(Connection, (c) => same(c._id, id) && same(c.receiverId, userId) && c.status === 'pending'), { status: 'accepted' }),
  rejectConnection: async (id, userId) => update(Connection,
    findOne(Connection, (c) => same(c._id, id) && same(c.receiverId, userId) && c.status === 'pending'), { status: 'rejected' }),
};

// messageService.js
export const messageService = {
  getConversation: async (userId, studentId) => {
    checkExists(User, userId);
    checkExists(User, studentId);
    return all(Message)
      .filter((m) => (same(m.senderId, userId) && same(m.receiverId, studentId)) || (same(m.senderId, studentId) && same(m.receiverId, userId)))
      .sort((a, b) => a.createdAt - b.createdAt).map((m) => out(Message, m));
  },
  sendMessage: async (senderId, receiverId, content) => {
    checkExists(User, senderId);
    checkExists(User, receiverId);
    if (same(senderId, receiverId)) throw new Error('Cannot send a message to yourself');
    return insert(Message, { senderId, receiverId, content });
  },
};

// invitationService.js
export const invitationService = {
  getInvitations: async (userId) => all(Invitation).filter((i) => same(i.receiverId, userId)).sort(byNewest).map((i) => out(Invitation, i)),
  createInvitation: async (senderId, data) => {
    checkExists(User, senderId);
    checkExists(User, data.receiverId);
    if (same(senderId, data.receiverId)) throw new Error('Cannot invite yourself');
    if (data.clubId) checkExists(Club, data.clubId);
    if (data.activityId) checkExists(Activity, data.activityId);
    if (findOne(Invitation, (i) => same(i.senderId, senderId) && same(i.receiverId, data.receiverId) && i.type === data.type
      && i.title === data.title && same(i.clubId, data.clubId) && same(i.activityId, data.activityId) && i.status === 'pending')) {
      throw new Error('Invitation already exists');
    }
    return insert(Invitation, { senderId, ...data });
  },
  acceptInvitation: async (id, userId) => update(Invitation,
    findOne(Invitation, (i) => same(i._id, id) && same(i.receiverId, userId) && i.status === 'pending'), { status: 'accepted' }),
  declineInvitation: async (id, userId) => update(Invitation,
    findOne(Invitation, (i) => same(i._id, id) && same(i.receiverId, userId) && i.status === 'pending'), { status: 'declined' }),
};

// reportService.js
export const reportService = {
  createReport: async (reporterId, data) => {
    checkExists(User, reporterId);
    const Target = { user: User, club: Club, activity: Activity }[data.targetType];
    if (!Target) throw new Error('Invalid report target type');
    checkExists(Target, data.targetId);
    return insert(Report, { reporterId, targetType: data.targetType, targetId: data.targetId, reason: data.reason, details: data.details });
  },
  getReports: async () => all(Report).sort(byNewest).map((r) => out(Report, r)),
  resolveReport: async (id, adminId, decisionNote) => update(Report,
    findOne(Report, (r) => same(r._id, id) && r.status === 'pending'), { status: 'resolved', resolvedBy: adminId, decisionNote }),
  dismissReport: async (id, adminId, decisionNote) => update(Report,
    findOne(Report, (r) => same(r._id, id) && r.status === 'pending'), { status: 'dismissed', resolvedBy: adminId, decisionNote }),
};

// adminService.js
const studentRecord = (id) => findOne(User, (u) => same(u._id, id) && u.role === 'student');

export const adminService = {
  getStudents: async (status) => all(User)
    .filter((u) => u.role === 'student' && (!status || u.accountStatus === status))
    .sort(byNewest).map((u) => out(User, u)),
  getStudentAccount: async (id) => out(User, studentRecord(id)),
  updateStudentAccount: async (id, data) =>
    update(User, studentRecord(id), { name: data.name, accountStatus: data.accountStatus }),
  getPendingClubs: async () => all(Club).filter((c) => c.status === 'pending').map((c) => out(Club, c)),
  getAllActivities: async () => all(Activity).filter((a) => a.status !== 'removed')
    .sort((a, b) => a.dateTime - b.dateTime).map((a) => out(Activity, a)),
  removeActivity: async (id) =>
    update(Activity, findOne(Activity, (a) => same(a._id, id) && a.status !== 'removed'), { status: 'removed' }),
};

export const models = { User, Profile, Category, Club, Activity, Connection };
