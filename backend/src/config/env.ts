import dotenv from 'dotenv';

dotenv.config();

// Jest sets NODE_ENV to "test", so tests automatically use the test database.
const isTest = process.env.NODE_ENV === 'test';

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: (isTest ? process.env.TEST_MONGODB_URI : process.env.MONGODB_URI) ?? '',
  jwtSecret: process.env.JWT_SECRET ?? '',
  jwtExpiresIn: '1d',
};