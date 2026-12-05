import ApiError from '../utils/ApiError.js';
import { sendError } from '../utils/apiResponse.js';
import env from '../config/env.js';

// Turns errors that are not ApiErrors (body parser, Mongoose, MongoDB)
// into ApiErrors with the right status code. Mongoose and MongoDB errors
// are recognized by name, so this file does not need to import Mongoose.
function toApiError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  // Invalid JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return ApiError.badRequest('Request body is not valid JSON');
  }

  // Request body larger than the express.json limit
  if (err.type === 'entity.too.large') {
    return new ApiError(413, 'Request body is too large');
  }

  // Mongoose schema validation failed
  if (err.name === 'ValidationError' && err.errors) {
    const errors = {};
    for (const fieldError of Object.values(err.errors)) {
      errors[fieldError.path] = fieldError.message;
    }
    return ApiError.validation(errors);
  }

  // A value could not be cast to the schema type, e.g. an invalid ObjectId
  if (err.name === 'CastError') {
    return ApiError.validation({ [err.path]: `"${err.value}" is not a valid ${err.kind}` });
  }

  // MongoDB unique index violation
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || err.keyPattern || {});
    return ApiError.conflict(
      fields.length ? `${fields.join(', ')} already exists` : 'This resource already exists',
    );
  }

  // Plain errors thrown by the services, e.g. new Error('Club not found')
  if (err.constructor === Error && typeof err.message === 'string') {
    const message = err.message;
    if (message === 'Invalid ID') {
      return ApiError.badRequest('Invalid id');
    }
    if (/not found$/i.test(message)) {
      return ApiError.notFound(message);
    }
    if (/already exists$/i.test(message)) {
      return ApiError.conflict(message);
    }
    if (/^cannot /i.test(message) || /^invalid /i.test(message)) {
      return ApiError.badRequest(message);
    }
  }

  // Errors from other libraries that already carry an HTTP status
  const status = err.status || err.statusCode;
  if (status >= 400 && status < 500) {
    return new ApiError(status, err.message);
  }

  return null;
}

// Must keep all four parameters so Express treats it as an error handler.
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  const apiError = toApiError(err);

  if (apiError) {
    return sendError(res, {
      status: apiError.status,
      message: apiError.message,
      errors: apiError.errors,
    });
  }

  // Unexpected error: log it, and hide the details from the client in production.
  console.error(err);
  return sendError(res, {
    status: 500,
    message: env.isProduction ? 'Something went wrong' : err.message,
  });
}
