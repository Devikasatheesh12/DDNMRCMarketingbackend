const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router();

/**
 * GET: Fetch all active users with roles
 */
router.get("/findallusers", verifytoken.verifyToken, async (req, res) => {
  const query = `
    SELECT  
      u.user_id,
      u.user_name,
      u.user_staffname,
      u.user_status,
      r.role_status,
      r.role_name
    FROM user_table u
    JOIN roles_table r 
      ON u.user_role = r.role_id
    WHERE r.role_status = 1
      AND u.user_status = 1
  `;

  try {
    const result = await dbconnect.query(query);

    if (!result || result.length === 0) {
      return res.json({ status: "Not Found", users: [] });
    }

    return res.json({ status: "Success", users: result });
  } catch (err) {
    return res.status(500).json({
      status: "Database Error",
      error: err.message,
    });
  }
});

/**
 * GET: Fetch all active roles
 */
router.get("/findallroles", verifytoken.verifyToken, async (req, res) => {
  const query = `
    SELECT role_id, role_name, role_description, role_status
    FROM roles_table
    WHERE role_status = 1
    ORDER BY role_name
  `;

  try {
    const result = await dbconnect.query(query);

    if (!result || result.length === 0) {
      return res.json({ status: "Not Found", roles: [] });
    }

    return res.json({ status: "Success", roles: result });
  } catch (err) {
    return res.status(500).json({
      status: "Database Error",
      error: err.message,
    });
  }
});

/**
 * GET: Active roles (minimal)
 */
router.get("/activeRoles", verifytoken.verifyToken, async (req, res) => {
  const query = `
    SELECT role_id, role_name
    FROM roles_table
    WHERE role_status = 1
    ORDER BY role_name
  `;

  try {
    const result = await dbconnect.query(query);

    return res.json({
      status: "Success",
      roles: result || [],
    });
  } catch (err) {
    return res.status(500).json({
      status: "Database Error",
      error: err.message,
    });
  }
});

/**
 * POST: Add user
 * NOTE: You SHOULD enforce admin role here
 */
router.post("/adduser", verifytoken.verifyToken, async (req, res) => {
  const { user_name, user_display, user_password, user_role } = req.body;

  if (!user_name || !user_display || !user_password || !user_role) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    INSERT INTO user_table
      (user_name, user_staffname, user_pass, user_role, user_crtdby, user_updby)
    VALUES (?, ?, ?, ?, 1, 1)
  `;

  try {
    await dbconnect.query(query, [
      user_name,
      user_display,
      user_password,
      user_role,
    ]);

    return res.json({ status: "success" });
  } catch (err) {
    return res.status(400).json({
      status: "fail",
      error: err.message,
    });
  }
});

module.exports = router;
