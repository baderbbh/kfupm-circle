import ApiError from '../utils/ApiError.js';
import { getClubById } from '../services/clubService.js';
import { getActivityById } from '../services/activityService.js';

// Club ownership checks. A club can be managed by its manager (managerId)
// and by admins. Every middleware here must run after authenticate.

export function canManageClub(user, club) {
  if (user.role === 'admin') {
    return true;
  }
  return user.role === 'manager' && club.managerId?.toString() === user._id.toString();
}

async function loadManagedClub(user, clubId) {
  const club = await getClubById(clubId);
  if (!club) {
    throw ApiError.notFound('Club not found');
  }
  if (!canManageClub(user, club)) {
    throw ApiError.forbidden('Only the manager of this club can do this');
  }
  return club;
}

// The club id comes from a route parameter, e.g. /clubs/:id/announcements.
// Sets req.club.
export function requireClubManager(param = 'id') {
  return async (req, res, next) => {
    req.club = await loadManagedClub(req.user, req.params[param]);
    next();
  };
}

// The club id comes from the request body, e.g. { "clubId": "..." }.
// Sets req.club.
export function requireClubManagerFromBody(field = 'clubId') {
  return async (req, res, next) => {
    req.club = await loadManagedClub(req.user, req.body[field]);
    next();
  };
}

// The activity id comes from a route parameter; the check uses the club the
// activity belongs to. Sets req.activity and req.club.
export function requireActivityManager(param = 'id') {
  return async (req, res, next) => {
    const activity = await getActivityById(req.params[param]);
    if (!activity) {
      throw ApiError.notFound('Activity not found');
    }
    req.club = await loadManagedClub(req.user, activity.clubId);
    req.activity = activity;
    next();
  };
}
