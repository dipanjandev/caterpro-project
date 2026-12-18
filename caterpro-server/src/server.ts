import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

/**
 * প্রথমে ডাটাবেসে কানেক্ট হয়ে তারপর নির্ধারিত পোর্টে Express HTTP সার্ভার চালু করে।
 */
async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    app.listen(env.PORT, () => {
      console.log(`CaterPro server listening on http://localhost:${env.PORT}`);
    });
  } catch (error: unknown) {
    console.error("Failed to start CaterPro server:", error);
    process.exit(1);
  }
}

void startServer();
