import mongoose from "mongoose";
import env from "../config/env.js";

/**
 * @file database.js
 * @description MongoDB connection manager.
 */

mongoose.set("strictQuery", true);

/**
 * Connects to MongoDB.
 *
 * @returns {Promise<void>}
 */
export async function connectDatabase() {
  try {
    await mongoose.connect(env.mongodbUri, {
      autoIndex: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    });

    console.log(
      `MongoDB connected successfully: ${mongoose.connection.host}`
    );
  } catch (error) {
    console.error("MongoDB connection failed.");
    console.error(error);

    process.exit(1);
  }
}

/**
 * Gracefully closes MongoDB connection.
 *
 * @returns {Promise<void>}
 */
export async function disconnectDatabase() {
  await mongoose.connection.close();
}

/**
 * MongoDB connection event listeners.
 */
mongoose.connection.on("connected", () => {
  console.log("MongoDB connection established.");
});

mongoose.connection.on("error", (error) => {
  console.error("MongoDB error:", error);
});

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB disconnected.");
});

process.on("SIGINT", async () => {
  await disconnectDatabase();
  process.exit(0);
});