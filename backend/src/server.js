import app from "./app.js";
import { connectDatabase } from "./database/database.js";
import env from "./config/env.js";

async function startServer() {
  try {
    await connectDatabase();

    app.listen(env.port, () => {
      console.log("===========================================");
      console.log(" Server Started Successfully");
      console.log("===========================================");
      console.log(`Environment : ${env.nodeEnv}`);
      console.log(`Port        : ${env.port}`);
      console.log(`API         : http://localhost:${env.port}`);
      console.log("===========================================");
    });
  } catch (error) {
    console.error("Failed to start server.");
    console.error(error);
    process.exit(1);
  }
}

startServer();