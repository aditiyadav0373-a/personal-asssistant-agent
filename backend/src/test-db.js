import { pool } from "./config/db.js";

async function testConnection() {
    try {
        console.log("Checking database connection...");

        const result = await pool.query(
            "SELECT NOW() AS current_time"
        );

        console.log("Database connected successfully!");

        console.log(
            "Database time:",
            result.rows[0].current_time
        );

    } catch (error) {
        console.error("Connection failed!");
        console.error("Error code:", error.code);
        console.error("Error message:", error.message);

    } finally {
        await pool.end();
    }
}

testConnection();