import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL missing in .env");
}

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,

    ssl: {
        rejectUnauthorized: false
    },

    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 30000,
    max: 5
});

pool.on("connect", () => {
    console.log("PostgreSQL connection established!");
});

pool.on("error", (error) => {
    console.error("Unexpected database error:", error.message);
});