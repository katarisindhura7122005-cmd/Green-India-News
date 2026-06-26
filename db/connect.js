import mongoose from 'mongoose';
import dns from 'dns';

dns.setServers(['8.8.8.8', '1.1.1.1']);

let isConnected = false;

export async function connectDB() {
  if (isConnected) return mongoose.connection;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Add it to your .env file — see README.md "MongoDB setup" for how to get this from your Atlas dashboard.'
    );
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    // Mongoose 8 needs no extra options for modern connection strings,
    // but dbName lets you keep it out of the URI if you prefer.
    dbName: process.env.MONGODB_DB_NAME || undefined,
  });

  isConnected = true;
  console.log(`MongoDB connected → ${mongoose.connection.name}`);

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });
  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.warn('MongoDB disconnected');
  });

  return mongoose.connection;
}

export default connectDB;
