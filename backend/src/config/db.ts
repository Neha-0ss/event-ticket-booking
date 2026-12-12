import mongoose from 'mongoose';

export async function connectDB(uri: string): Promise<void> {
  if (!uri) {
    throw new Error('MongoDB connection string is missing. Check your .env file.');
  }
  await mongoose.connect(uri);
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}