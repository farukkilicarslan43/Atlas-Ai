
/**
 * ATLAS AI 2.0
 * PostgreSQL Database Connection
 */

const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  console.error("ATLAS: DATABASE_URL is missing.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  application_name: "ATLAS AI 2.0"
});

pool.on("connect", () => {
  console.log("ATLAS: PostgreSQL client connected.");
});

pool.on("error", (error) => {
  console.error("ATLAS PostgreSQL pool error:", error.message);
});

async function connectDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is missing.");
  }

  const client = await pool.connect();

  try {
    await client.query("SELECT NOW()");
    console.log("ATLAS: PostgreSQL connection established.");
  } finally {
    client.release();
  }
}

async function query(text, params = []) {
  return pool.query(text, params);
}

async function closeDatabase() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  connectDatabase,
  closeDatabase
};
