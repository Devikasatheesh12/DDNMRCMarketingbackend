import express from "express";
import dbconnect from "../dbconnection.js";
import jwt from "jsonwebtoken";

const router = express.Router();


const normalizeInput = (value) => {
  return (value || "").trim().replace(/\s+/g, " ");
};
router.post("/login", async (req, res) => {
 
  // ✅ Normalize both inputs — handles all spacing issues
  const user_name = normalizeInput(req.body.user_name);
  const user_pass = normalizeInput(req.body.user_pass);
 
  if (!user_name || !user_pass) {
    return res.status(400).json({
      status: "error",
      message: "Username and password are required",
    });
  }
 
  // ✅ COLLATE utf8mb4_bin = case-sensitive + encoding-safe
  // ✅ TRIM() in SQL also handles any spaces stored in the DB itself
  const query = `
    SELECT 
      user_id,
      user_name,
      user_pass,
      user_role,
      user_status
    FROM user_table
    WHERE TRIM(user_name) COLLATE utf8mb4_bin = ?
      AND TRIM(user_pass) COLLATE utf8mb4_bin = ?
      AND user_status = 1
    LIMIT 1
  `;
 
  try {
    const result = await dbconnect.query(query, [
      user_name,
      user_pass,
    ]);
 
    if (!result || result.length === 0) {
      return res.status(401).json({
        status: "notfound",
        message: "Invalid username or password",
      });
    }
 
    const payload = {
      id: result[0].user_id,
      user_name: result[0].user_name,
      role: result[0].user_role,
    };
 
    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET || "secretkey",
      { expiresIn: "1h" }
    );
 
    return res.json({
      status: "success",
      token,
      user_id: result[0].user_id,
      user_name: result[0].user_name,
      roleid: result[0].user_role,
    });
 
  } catch (error) {
    console.error("Login DB Error:", error);
    return res.status(500).json({
      status: "error",
      message: "Server error",
    });
  }
});


export default router;

