import express from 'express';
import applyCommonMiddleware from './middleware/common.js';
import apiRoutes from './routes/index.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

// The Express app is built here and started in server.js, so tests can
// import the app without opening a port.
const app = express();

applyCommonMiddleware(app);

app.use('/api', apiRoutes);

// These two must stay last: unmatched routes, then the error handler.
app.use(notFound);
app.use(errorHandler);

export default app;
