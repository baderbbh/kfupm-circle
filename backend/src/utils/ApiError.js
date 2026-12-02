// Throw an ApiError anywhere in a route, controller, or service, and the
// global error handler turns it into a JSON error response.
//
//   throw ApiError.notFound('Club not found');
//   throw ApiError.conflict('Email is already registered');
//
// Express 5 passes errors from async handlers to the error handler
// automatically, so no try/catch is needed just to forward them.
export default class ApiError extends Error {
  constructor(status, message, code = 'ERROR', details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'Bad request', details) {
    return new ApiError(400, message, 'BAD_REQUEST', details);
  }

  static validation(details, message = 'Some fields are invalid') {
    return new ApiError(400, message, 'VALIDATION_ERROR', details);
  }

  static unauthorized(message = 'Please sign in to continue') {
    return new ApiError(401, message, 'UNAUTHORIZED');
  }

  static forbidden(message = 'You do not have permission to do this') {
    return new ApiError(403, message, 'FORBIDDEN');
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, message, 'NOT_FOUND');
  }

  static conflict(message = 'This resource already exists', details) {
    return new ApiError(409, message, 'CONFLICT', details);
  }

  static internal(message = 'Something went wrong') {
    return new ApiError(500, message, 'INTERNAL_ERROR');
  }
}
