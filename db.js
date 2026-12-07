import mongoose from 'mongoose';

let connectionPromise = null;

export function connectDB() {
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI, { bufferCommands: false });
  }
  return connectionPromise;
}
