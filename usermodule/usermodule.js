const express = require('express');
const dbconnect = require('../dbconnection');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const verifytoken = require("../tokenverify");
const router = express.Router();


router.use(cors());
router.use(express.json());

router.get("/findallusers", verifytoken.verifyToken, (req, res) => {
  const query = `SELECT  
  u.user_id,
  u.user_name,
  u.user_staffname,
  user_status,
  role_status,
  r.role_name
FROM user_table u
JOIN roles_table r 
  ON u.user_role = r.role_id
WHERE r.role_status = 1
  AND u.user_status = 1;
`;

  jwt.verify(req.session.token, "secretkey", (err, authData) => {
    if (err) {
      res.sendStatus(403);
    } else {
      dbconnect.query(query, (error, result) => {
        if (!result) {
          res.json({ status: "Not Found" });
        } else {
          res.json({ response: result, authData });
        }
      });
    }
  });
});



router.get(
  "/findallroles",
  verifytoken.verifyToken,
  (req, res) => {

    const query = `
      SELECT role_id, role_name,role_description,role_status
      FROM roles_table
      WHERE role_status = 1            
      ORDER BY role_name
    `;

    jwt.verify(req.token, "secretkey", (err, authData) => {
      if (err) {
        res.sendStatus(403);
      } else {
        dbconnect.query(query, (error, result) => {
          if (error) {
            res.status(500).json({ status: "Database Error", error });
          } else if (result.length === 0) {
            res.json({ status: "Not Found" });
          } else {
            res.json({ response: result, authData });
          }
        });
      }
    });
  }
);

router.get("/activeRoles", verifytoken.verifyToken, (req, res) => {
  const query = `
    SELECT role_id, role_name
    FROM roles_table
    WHERE role_status = 1
    ORDER BY role_name
  `;


  jwt.verify(req.token, "secretkey", (err, authData) => {
    if (err) {
      return res.sendStatus(403);
    }

    dbconnect.query(query, (error, result) => {
      if (error) {
        return res.status(500).json({ status: "Database Error", error });
      }

      if (!result || result.length === 0) {
        return res.json({ status: "Not Found", roles: [] });
      }

      res.json({ status: "Success", roles: result, authData });
    });
  });
});


router.post("/adduser", verifytoken.verifyToken, (req, res) => {
  const query = `
    INSERT INTO user_table
    (user_name, user_staffname, user_pass, user_role)
    VALUES (?, ?, ?, ?)
  `;


  jwt.verify(req.session.token, "secretkey", (err, authData) => {
    if (err) {
      return res.sendStatus(403);
    }

    dbconnect.query(
      query,
      [
        req.body.user_name,
        req.body.user_display,
        req.body.user_password,
        req.body.user_role,
      ],
      (error, result) => {
        if (error) {
          return res.json({ status: "fail", error: error.sqlMessage });
        }
        res.json({ status: "success" });
      }
    );
  });
});









module.exports = router;