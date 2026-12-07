import mongoose from "mongoose";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/PromptToInvoice";

// Cache the connection on globalThis so a warm serverless instance reuses it
// instead of opening a new one per request.
const cache = (globalThis.__mongooseCache ||= { promise: null });

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
      .then((m) => {
        console.log("DB CONNECTED");
        return m.connection;
      })
      .catch((err) => {
        cache.promise = null; // allow a retry on the next request
        throw err;
      });
  }

  return cache.promise;
};
