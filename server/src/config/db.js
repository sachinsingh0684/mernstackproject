import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('<username>') || uri.includes('<password>') || uri.includes('<cluster-url>')) {
    throw new Error(
      'MONGO_URI is not configured. Copy server/.env.example to server/.env and add your MongoDB Atlas URI.'
    );
  }
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB Atlas connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}
