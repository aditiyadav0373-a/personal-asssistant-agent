import express from "express";
import { pool } from "../config/db.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Email routes working!"
  });
});

export default router;