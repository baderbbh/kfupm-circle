import ApiError from '../utils/ApiError.js';
import { verifyToken, isTokenRevoked } from '../utils/token.js';
import { findUserById } from '../services/userService.js';

// Requires a valid sign-in token: "Authorization: Bearer <token>".
// On success, req.user is the signed-in user's document and req.auth is the
// token payload. The user is loaded on every request, so suspended or
// deleted accounts lose access right away.
export async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(ApiError.unauthorized('Please sign in to continue'));
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    const message = error.name === 'TokenExpiredError'
      ? 'Your session has expired. Please sign in again'
      : 'Your session is not valid. Please sign in again';
    return next(ApiError.unauthorized(message));
  }

  if (isTokenRevoked(payload)) {
    return next(ApiError.unauthorized('You have signed out. Please sign in again'));
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    return next(ApiError.unauthorized('This account no longer exists'));
  }

  if (user.accountStatus === 'suspended') {
    return next(new ApiError(403, 'This account is suspended', 'ACCOUNT_SUSPENDED'));
  }

  req.user = user;
  req.auth = payload;
  return next();
}

// Allows only the listed roles, e.g. requireRole('admin') or
// requireRole('manager', 'admin'). Must run after authenticate.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden(`Only ${roles.join(' or ')} accounts can do this`));
    }
    return next();
  };
}
