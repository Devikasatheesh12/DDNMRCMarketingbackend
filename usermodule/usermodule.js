const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router();

/**
 * GET: Fetch all active users with roles
 */

router.get(
  "/findallusers",
  verifytoken.verifyToken,
  async (req, res) => {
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
        return res.json({
          status: "Not Found",
          users: [],
        });
      }

      return res.json({
        status: "Success",
        users: result,
      });
    } catch (err) {
      return res.status(500).json({
        status: "Database Error",
        error: err.message,
      });
    }
  }
);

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
 * GET: Active roles 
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
 */
router.post("/adduser", verifytoken.verifyToken, async (req, res) => {
  const { user_name, user_display, user_password, user_role, user_crtby } = req.body;

  if (!user_name || !user_display || !user_password || !user_role) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    INSERT INTO user_table
      (user_name, user_staffname, user_pass, user_role, user_crtdby)
    VALUES (?, ?, ?, ?, ?)
  `;

  try {
    await dbconnect.query(query, [
      user_name,
      user_display,
      user_password,
      user_role,
      user_crtby,
    ]);

    return res.json({ status: "success" });
  } catch (err) {
    return res.status(400).json({
      status: "fail",
      error: err.message,
    });
  }
});


//post role
router.post("/addrole", verifytoken.verifyToken, async (req, res) => {
  const { role_name, role_description, role_crtby } = req.body;

  if (!role_name || !role_description) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    INSERT INTO roles_table
      (role_name, role_description, role_crtby)
    VALUES (?, ?, ?)
  `;

  try {
    await dbconnect.query(query, [
      role_name,
      role_description,
      role_crtby,
    ]);

    return res.json({ status: "success" });
  } catch (err) {
    return res.status(400).json({
      status: "fail",
      error: err.message,
    });
  }
});


//edituser
router.get("/edituser/:user_id", verifytoken.verifyToken, async (req, res) => {
  const query = `
    SELECT u.user_id, u.user_name, u.user_staffname, u.user_role, u.user_pass, u.user_status, r.role_name 
FROM user_table u
LEFT JOIN roles_table r ON r.role_id = u.user_role
WHERE u.user_id = ?

  `;

  try {
    const result = await dbconnect.query(query, [req.params.user_id]);

    return res.json({
      status: "Success",
      response: result || [],
    });
  } catch (err) {
    return res.status(500).json({
      status: "Database Error",
      error: err.message,
    });
  }
});

router.post("/updateuser", verifytoken.verifyToken, async (req, res) => {
  const {
    user_name,
    user_display,
    user_role,
    user_password,
    user_status,
    user_updby,
    user_id,
  } = req.body;

  if (!user_id || !user_name || !user_role) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    UPDATE user_table
    SET user_name = ?, user_staffname = ?, user_role = ?, user_pass = ?, user_status = ?, user_updby = ?
    WHERE user_id = ?
  `;

  try {
    await dbconnect.query(query, [
      user_name,
      user_display,
      user_role,
      user_password,
      user_status,
      user_updby,
      user_id,
    ]);

    return res.json({ status: "success" });
  } catch (err) {
    console.error("Update error:", err);
    return res.status(400).json({
      status: "fail",
      error: err.message,
    });
  }
});

//editroledata
router.get("/editroles/:role_id", verifytoken.verifyToken, async (req, res) => {
  const query = `
    SELECT *
    FROM roles_table
    WHERE role_id = ?
  `;

  try {
    const [rows] = await dbconnect.query(query, [req.params.role_id]);

    return res.json({
      status: "Success",
      response: rows,
    });
  } catch (err) {
    return res.status(500).json({
      status: "Database Error",
      error: err.message,
    });
  }
});

// updaterole
router.post("/updateroles", verifytoken.verifyToken, async (req, res) => {
  const { role_name, role_description, role_status, role_updby, role_id } = req.body;

  // Validate required fields
  if (!role_id || !role_name) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    UPDATE roles_table
    SET role_name = ?, role_description = ?, role_status = ?, role_updby = ?
    WHERE role_id = ?
  `;

  try {
    // Execute query
    const result = await dbconnect.query(query, [
      role_name,
      role_description,
      role_status,
      role_updby,
      role_id,
    ]);

    // If using your wrapper, check result.affectedRows
    if (!result.affectedRows || result.affectedRows === 0) {
      return res.status(404).json({
        status: "fail",
        message: "Role not found or no changes made",
      });
    }

    return res.json({ status: "success" });
  } catch (err) {
    console.error("Role update error:", err);
    return res.status(500).json({
      status: "fail",
      error: err.message,
    });
  }
});

// delete role 
router.post("/deleteroles/:role_id", verifytoken.verifyToken, async (req, res) => {
  const { role_id } = req.params;

  if (!role_id) {
    return res.status(400).json({
      status: "fail",
      message: "Missing role_id",
    });
  }

  const query = "DELETE FROM roles_table WHERE role_id = ?";

  try {
    const result = await dbconnect.query(query, [role_id]);

    // Check if a row was actually deleted
    if (!result.affectedRows || result.affectedRows === 0) {
      return res.status(404).json({
        status: "fail",
        message: "Role not found or already deleted",
      });
    }

    return res.json({
      status: "success",
      message: "Role deleted successfully",
    });
  } catch (err) {
    console.error("Delete role error:", err);
    return res.status(500).json({
      status: "fail",
      error: err.message,
    });
  }
});


// Delete user
router.post("/deleteuser/:user_id", verifytoken.verifyToken, async (req, res) => {
  const { user_id } = req.params;

  if (!user_id) {
    return res.status(400).json({ status: "fail", message: "Missing user_id" });
  }

  const query = "DELETE FROM user_table WHERE user_id = ?";

  try {
    const result = await dbconnect.query(query, [user_id]); // no destructuring
    console.log("Delete result:", result);

    // For mysql2 without destructuring, result might be [rows, fields]
    // So let's handle both cases
    const affectedRows = Array.isArray(result) ? result[0].affectedRows : result.affectedRows;

    if (!affectedRows || affectedRows === 0) {
      return res.status(404).json({ status: "fail", message: "User not found or already deleted" });
    }

    return res.json({ status: "success", message: "User deleted successfully" });
  } catch (err) {
    console.error("Delete user error:", err);
    return res.status(500).json({ status: "fail", error: err.message });
  }
});


router.get(
  "/fetchurlbasedonrole/:userpgm_pgm/:user_id",
  verifytoken.verifyToken,
  async (req, res) => {
    const { userpgm_pgm, user_id } = req.params;

    const query = `
  SELECT 
    pgm_id, 
    pgm_menu, 
    pgm_icon, 
    pgm_parent, 
    pgm_url, 
    pgm_status
  FROM programs_tbl 
  WHERE FIND_IN_SET(pgm_id, (
    SELECT x.userpgm_programs
    FROM userpgm_tbl x
    JOIN user_table y 
      ON y.user_role = x.userpgm_pgm
    WHERE y.user_role = ? AND y.user_id = ?
  ))

  UNION

  SELECT 
    pgm_id, 
    pgm_menu, 
    pgm_icon, 
    pgm_parent, 
    pgm_url, 
    pgm_status
  FROM programs_tbl
  WHERE pgm_id IN (10,11,12,13,15,16,22,23);
`;


    try {
      const result = await dbconnect.query(query, [userpgm_pgm, user_id]);

      if (!result || result.length === 0) {
        return res.json({
          status: "Not Found",
          data: [],
        });
      }

      return res.json({
        status: "Success",
        data: result,
      });
    } catch (err) {
      return res.status(500).json({
        status: "Database Error",
        error: err.message,
      });
    }
  }
);

router.get(
  "/fetchprogrambasedonrole/:userpgm_pgm/:user_id",
  verifytoken.verifyToken,
  async (req, res) => {
    const { userpgm_pgm, user_id } = req.params;

    const query = `SELECT  pgm_id,
  pgm_menu,
  pgm_icon,
  pgm_parent,
  pgm_url
FROM programs_tbl
WHERE pgm_status = 1
  AND FIND_IN_SET(
    pgm_id,
    (
      SELECT x.userpgm_programs
      FROM userpgm_tbl x
      JOIN user_table y
        ON y.user_role = x.userpgm_pgm
      WHERE y.user_role = ? 
        AND y.user_id = ?
    )
  )

UNION

SELECT 
  pgm_id,
  pgm_menu,
  pgm_icon,
  pgm_parent,
  pgm_url
FROM programs_tbl
WHERE pgm_id IN (10,11,12,13,15,16,22,23)
  AND pgm_status = 1;

    `;

    try {
      const result = await dbconnect.query(query, [userpgm_pgm, user_id]);

      if (!result || result.length === 0) {
        return res.json({
          status: "Not Found",
          data: [],
        });
      }

      return res.json({
        status: "Success",
        data: result,
      });
    } catch (err) {
      return res.status(500).json({
        status: "Database Error",
        error: err.message,
      });
    }
  }
);



module.exports = router;
