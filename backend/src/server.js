import app from './app.js';
import env from './config/env.js';
import connectDB from './config/db.js';

await connectDB();

const server = app.listen(env.port, () => {
  console.log(`KFUPM Circle API running on http://localhost:${env.port} (${env.nodeEnv})`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already in use. Change PORT in backend/.env.`);
  } else {
    console.error('Server failed to start:', error);
  }
  process.exit(1);
});
