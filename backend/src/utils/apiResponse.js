// Every API response uses one of these two shapes, so the front end can
// always check `success` first.
//
// Success:
// {
//   "success": true,
//   "message": "Club created",
//   "data": { ... },
//   "meta": { "page": 1, "limit": 20, "total": 57 }   <- only for lists
// }
//
// Error:
// {
//   "success": false,
//   "message": "Email is already registered",
//   "error": {
//     "code": "CONFLICT",
//     "details": [ ... ]                               <- only when useful
//   }
// }

export function sendSuccess(res, { status = 200, message = 'OK', data = null, meta } = {}) {
  const body = { success: true, message, data };
  if (meta) {
    body.meta = meta;
  }
  return res.status(status).json(body);
}

export function sendCreated(res, { message = 'Created', data = null } = {}) {
  return sendSuccess(res, { status: 201, message, data });
}

// 204 responses have no body.
export function sendNoContent(res) {
  return res.status(204).end();
}

export function sendError(res, { status = 500, message = 'Something went wrong', code = 'INTERNAL_ERROR', details } = {}) {
  const error = { code };
  if (details) {
    error.details = details;
  }
  return res.status(status).json({ success: false, message, error });
}
