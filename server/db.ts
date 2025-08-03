import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

// Development: Use Neon PostgreSQL (accessible from Replit)
// Production: Use AWS RDS PostgreSQL or DATABASE_URL from Secrets Manager
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Create connection pool with standard PostgreSQL driver
export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  allowExitOnIdle: false
});

export const db = drizzle(pool, { schema });

// Test database connection on startup with retry logic
async function testDatabaseConnection() {
  let retries = 3;
  while (retries > 0) {
    try {
      const client = await pool.connect();
      await client.query('SELECT 1');
      client.release();
      const isAwsRds = databaseUrl?.includes('rds.amazonaws.com') || false;
      console.log(`Database connection established successfully ${isAwsRds ? '[AWS RDS]' : '[Neon]'}`);
      return;
    } catch (error) {
      console.error(`Database connection attempt failed (${4-retries}/3):`, error);
      retries--;
      if (retries > 0) {
        console.log('Retrying database connection in 2 seconds...');
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }
  console.error('Failed to establish database connection after 3 attempts');
}

testDatabaseConnection();