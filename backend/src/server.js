import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./config/db.js";

import emailRoutes from "./routes/emailRoutes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api", (req, res) => {
  res.send("API is working!");
});

// Home route
app.get("/", (req, res) => {
  res.send("Personal Assistant Agent API is running!");
});

// Database test route
app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      success: true,
      message: "Database connected successfully!",
      time: result.rows[0]
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({
      success: false,
      message: "Database connection failed"
    });
  }
});

// Server start
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});