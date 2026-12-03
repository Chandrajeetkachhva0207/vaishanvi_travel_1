import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import { env, projectRoot } from "../config/env.js";

async function migrate() {
  const schemaPath = path.join(projectRoot, "database", "schema.sql");
  const sql = await fs.readFile(schemaPath, "utf8");

  // Connect without database selected first so CREATE DATABASE IF NOT EXISTS works
  const connection = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  });

  try {
    await connection.query(sql);
    console.log(`MySQL schema applied successfully to database "${env.DB_NAME}".`);
  } finally {
    await connection.end();
  }
}

migrate().catch((err) => {
  console.error("Failed to run MySQL migration:", err instanceof Error ? err.message : err);
  process.exit(1);
});
