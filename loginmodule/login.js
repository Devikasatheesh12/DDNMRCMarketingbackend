const express = require("express");
const dbconnect = require("../dbconnection");
const jwt = require("jsonwebtoken");

const router = express.Router();

/**
 * POST: Login
 */
// router.post("/login", async (req, res) => {
//   const { user_name, user_pass } = req.body;

//   if (!user_name || !user_pass) {
//     return res.status(400).json({
//       status: "error",
//       message: "Username and password are required",
//     });
//   }

//   const query = `
//     SELECT 
//       user_id,
//       user_name,
//       user_pass,
//       user_role,
//       user_status
//     FROM user_table
//     WHERE BINARY user_name = ?
//       AND BINARY user_pass = ?
//       AND user_status = 1
//     LIMIT 1
//   `;

//   try {
//     const result = await dbconnect.query(query, [
//       user_name,
//       user_pass,
//     ]);

//     if (!result || result.length === 0) {
//       return res.status(401).json({
//         status: "notfound",
//         message: "Invalid username or password",
//       });
//     }

//     // Build JWT payload ONCE, properly
//     const payload = {
//       user_id: result[0].user_id,
//       user_name: result[0].user_name,
//       role: result[0].user_role,
//     };

//     const token = jwt.sign(
//       payload,
//       process.env.JWT_SECRET || "secretkey",
//       { expiresIn: "1h" }
//     );

//     return res.json({
//       status: "success",
//       token,
//       user: payload,
//     });

//   } catch (error) {
//     console.error("Login DB Error:", error);
//     return res.status(500).json({
//       status: "error",
//       message: "Server error",
//     });
//   }
// });
router.post("/login", async (req, res) => {
  const { user_name, user_pass } = req.body;

  if (!user_name || !user_pass) {
    return res.status(400).json({
      status: "error",
      message: "Username and password are required",
    });
  }

  const query = `
    SELECT 
      user_id,
      user_name,
      user_pass,
      user_role,
      user_status
    FROM user_table
    WHERE BINARY user_name = ?
      AND BINARY user_pass = ?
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

    // Build JWT payload
    const payload = {
      user_id: result[0].user_id,
      user_name: result[0].user_name,
      role: result[0].user_role,
    };

    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET || "secretkey",
      { expiresIn: "1h" }
    );

    // Send response matching frontend expectations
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



module.exports = router;
