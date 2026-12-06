
const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is missing.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

pool.on("error", (error) => {
  console.error("ATLAS database pool error:", error.message);
});

async function connectDatabase() {
  const client = await pool.connect();

  try {
    await client.query("SELECT 1");
    console.log("ATLAS PostgreSQL connection established.");
  } finally {
    client.release();
  }
}

module.exports = {
  pool,
  connectDatabase
};
