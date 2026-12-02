import ApiError from '../utils/ApiError.js';

// Runs when no route matched the request.
export default function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}
