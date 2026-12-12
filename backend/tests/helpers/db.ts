import mongoose from 'mongoose';
import { config } from '../../src/config/env';
import { connectDB, disconnectDB } from '../../src/config/db';

export async function connectTestDB(): Promise<void> {
  await connectDB(config.mongoUri);
}

// Empties every collection between tests so each test starts clean.
export async function clearDatabase(): Promise<void> {
  // Safety guard: never wipe a database that isn't clearly a test database.
  if (!mongoose.connection.name.includes('test')) {
    throw new Error(`Refusing to clear non-test database: ${mongoose.connection.name}`);
  }
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function closeTestDB(): Promise<void> {
  await disconnectDB();
}