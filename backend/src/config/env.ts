import dotenv from 'dotenv';
import type { SignOptions } from 'jsonwebtoken';
import { parseOrigins } from './cors';

dotenv.config({ quiet: true });

// Jest sets NODE_ENV to "test", so tests automatically use the test database.
const isTest = process.env.NODE_ENV === 'test';

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: (isTest ? process.env.TEST_MONGODB_URI : process.env.MONGODB_URI) ?? '',
  jwtSecret: process.env.JWT_SECRET ?? '',
  // Typed with the library's own type, so jwt.sign accepts it
  jwtExpiresIn: '1d' as SignOptions['expiresIn'],
  // Browser origins allowed to call the API. Empty means "any origin" (local development).
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
};