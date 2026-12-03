import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { verifyDatabaseConnection } from "./db/pool.js";

async function startServer() {
  try {
    await verifyDatabaseConnection();
    console.log(`Connected to MySQL database "${env.DB_NAME}" at ${env.DB_HOST}:${env.DB_PORT}`);
  } catch (error) {
    console.error(
      "Warning: Could not verify MySQL connection at startup:",
      error instanceof Error ? error.message : error,
    );
    console.error("Ensure MySQL is running and DB_PASSWORD in .env is configured.");
  }

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`Vaishnavi Travels API server listening on http://localhost:${env.PORT}`);
  });
}

void startServer();
