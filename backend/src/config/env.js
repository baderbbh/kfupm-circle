import 'dotenv/config';

// All environment settings are read here once, so the rest of the code
// imports them from this file instead of reading process.env directly.
const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5001,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI,
};

env.isProduction = env.nodeEnv === 'production';

export default env;
