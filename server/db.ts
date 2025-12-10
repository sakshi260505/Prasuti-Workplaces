import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import { getDatabaseUrl } from "./config";

neonConfig.webSocketConstructor = ws;

export let pool: Pool | null = null;
let drizzleDb: ReturnType<typeof drizzle> | null = null;
let hasDatabaseConnection = false;

export function initializeDatabase(): boolean {
  const databaseUrl = getDatabaseUrl();
  
  if (databaseUrl && databaseUrl.trim() !== '') {
    try {
      pool = new Pool({ connectionString: databaseUrl });
      drizzleDb = drizzle({ client: pool, schema });
      hasDatabaseConnection = true;
      console.log("[Database] Connected to PostgreSQL database");
      return true;
    } catch (error) {
      console.error("[Database] Failed to connect:", error);
      console.warn("[Database] Using in-memory storage fallback");
      hasDatabaseConnection = false;
      return false;
    }
  } else {
    console.warn("[Database] DATABASE_URL not configured - using in-memory storage fallback");
    console.warn("[Database] Data will not persist across server restarts");
    hasDatabaseConnection = false;
    return false;
  }
}

export function hasDatabaseUrl(): boolean {
  return hasDatabaseConnection;
}

export function getDb(): ReturnType<typeof drizzle> {
  if (!drizzleDb) {
    throw new Error("Database not initialized. Call initializeDatabase() first.");
  }
  return drizzleDb;
}

export { drizzleDb as db };
