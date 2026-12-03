import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

// Sign-in uses JSON Web Tokens. The front end sends the token in the
// Authorization header: "Authorization: Bearer <token>".

// Tokens revoked by logout, kept until they would have expired anyway.
// Stored in memory, so a server restart clears the list; tokens are short-lived.
const revokedTokens = new Map(); // jti -> expiry time in ms

export function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn, jwtid: crypto.randomUUID() },
  );
}

// Returns the token payload, or throws if the token is invalid or expired.
export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function revokeToken(payload) {
  revokedTokens.set(payload.jti, payload.exp * 1000);
}

export function isTokenRevoked(payload) {
  const now = Date.now();
  for (const [jti, expiresAt] of revokedTokens) {
    if (expiresAt <= now) {
      revokedTokens.delete(jti);
    }
  }
  return revokedTokens.has(payload.jti);
}
