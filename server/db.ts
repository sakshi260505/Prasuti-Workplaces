import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

// Allow fallback to in-memory storage when DATABASE_URL is not configured
export const hasDatabaseUrl = !!process.env.DATABASE_URL && process.env.DATABASE_URL.trim() !== '';

let pool: Pool | null = null;
let drizzleDb: ReturnType<typeof drizzle> | null = null;

if (hasDatabaseUrl) {
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  drizzleDb = drizzle({ client: pool, schema });
} else {
  console.warn("⚠️  DATABASE_URL not configured - using in-memory storage fallback");
  console.warn("⚠️  Data will not persist across server restarts");
}

export { pool };
export const db = drizzleDb as ReturnType<typeof drizzle>;
