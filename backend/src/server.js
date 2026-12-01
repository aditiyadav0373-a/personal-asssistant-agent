import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./config/db.js";
import chatRoutes from "./routes/chatRoutes.js";

dotenv.config();

const app = express();

app.set("trust proxy", 1);
app.use(cors());
app.use(express.json({ limit: "64kb" }));

app.get("/api", (req, res) => {
  res.json({
    success: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY)
  });
});

app.use("/api/chat", chatRoutes);

// Home route
app.get("/", (req, res) => {
  res.send("Personal Assistant Agent API is running!");
});

// Database test route
app.get("/api/test-db", async (req, res) => {
  if (!pool) {
    return res.status(503).json({
      success: false,
      message: "DATABASE_URL is not configured"
    });
  }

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
