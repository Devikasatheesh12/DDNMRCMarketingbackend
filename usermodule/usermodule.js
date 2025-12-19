const express = require('express');
const dbconnect = require('../dbconnection');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const verifytoken = require("../tokenverify");
const router = express.Router();


router.use(cors());
router.use(express.json());

router.get("/findallusers", verifytoken.verifyToken, (req, res) => {
  const query = `SELECT  u.user_id,u.user_name,r.role_name FROM user_table u JOIN roles_table r ON u.user_role = r.role_id WHERE r.role_status = 1`;
  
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
      SELECT role_id, role_name,role_description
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

module.exports = router;