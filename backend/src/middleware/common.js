import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import env from '../config/env.js';

// Middleware that every request goes through, in this order:
// security headers, CORS, request logging, then body parsing.
export default function applyCommonMiddleware(app) {
  // Sets safe HTTP headers and hides the X-Powered-By header.
  app.use(helmet());

  // Allows the React front end (CLIENT_ORIGIN) to call the API.
  // Several origins can be listed in CLIENT_ORIGIN, separated by commas.
  const allowedOrigins = env.clientOrigin.split(',').map((origin) => origin.trim());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  // Logs each request: short colored lines while developing,
  // standard Apache-style lines in production.
  // Skipped while the automated tests run, to keep their output readable.
  if (!env.isTest) {
    app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  }

  // Reads JSON and form bodies into req.body, with a size limit.
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
}
