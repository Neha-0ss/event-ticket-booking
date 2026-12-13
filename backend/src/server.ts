import app from './app';
import { connectDB } from './config/db';
import { config } from './config/env';

async function start(): Promise<void> {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET is missing. Check your .env file.');
  }
  if (process.env.NODE_ENV === 'production' && config.corsOrigins.length === 0) {
    console.warn('CORS_ORIGIN is not set: the API accepts requests from any website.');
  }
  await connectDB(config.mongoUri);
  app.listen(config.port, () => {
    console.log(`Server listening on port ${config.port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server:', (error as Error).message);
  process.exit(1);
});