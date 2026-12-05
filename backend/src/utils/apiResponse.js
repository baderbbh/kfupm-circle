// Every API response uses one of these shapes (Task 3 of the planning
// document), so the front end can always check `success` first.
//
// Success:            { "success": true, "message": "Profile updated successfully", "data": {} }
// Success with list:  { "success": true, "data": [] }
// Error:              { "success": false, "message": "Profile not found" }
// Validation error:   { "success": false, "message": "Invalid input",
//                       "errors": { "email": "A valid KFUPM email is required" } }

export function sendSuccess(res, { status = 200, message, data = null } = {}) {
  const body = { success: true };
  if (message) {
    body.message = message;
  }
  body.data = data;
  return res.status(status).json(body);
}

export function sendCreated(res, { message = 'Created successfully', data = null } = {}) {
  return sendSuccess(res, { status: 201, message, data });
}

export function sendError(res, { status = 500, message = 'Something went wrong', errors } = {}) {
  const body = { success: false, message };
  if (errors) {
    body.errors = errors;
  }
  return res.status(status).json(body);
}
