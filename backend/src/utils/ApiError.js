// Throw an ApiError anywhere in a route, controller, or service, and the
// global error handler turns it into a JSON error response.
//
//   throw ApiError.notFound('Club not found');
//   throw ApiError.conflict('Email is already registered');
//   throw ApiError.validation({ major: 'major is required' });
//
// Express 5 passes errors from async handlers to the error handler
// automatically, so no try/catch is needed just to forward them.
export default class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }

  static badRequest(message = 'Invalid data', errors) {
    return new ApiError(400, message, errors);
  }

  // errors: { fieldName: 'message', ... }
  static validation(errors, message = 'Invalid input') {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = 'Please sign in to continue') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'You do not have permission to do this') {
    return new ApiError(403, message);
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, message);
  }

  static conflict(message = 'This resource already exists') {
    return new ApiError(409, message);
  }

  static internal(message = 'Something went wrong') {
    return new ApiError(500, message);
  }
}
