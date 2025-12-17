const express = require('express');
const dbconnect = require('../dbconnection');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const router = express.Router();

// Middleware to allow CORS if needed
router.use(cors());
router.use(express.json());

router.post("/login", async (req, res) => {
    const { user_name, user_pass } = req.body;

    if (!user_name || !user_pass) {
        return res.status(400).json({ status: "error", message: "Username and password are required" });
    }

    const query = "SELECT * FROM user_table WHERE BINARY user_name = ? AND BINARY user_pass = ?";

    try {
        // Use the promise-based query
        const result = await dbconnect.query(query, [user_name, user_pass]);

        if (!result || result.length === 0) {
            return res.status(401).json({ status: "notfound", message: "Invalid username or password" });
        }

        const user = { id: result[0].user_id, username: result[0].user_name };

        // Generate JWT
        jwt.sign({ user }, process.env.JWT_SECRET || "secretkey", { expiresIn: "1h" }, (err, token) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ status: "error", message: "Token generation failed" });
            }

            res.json({
                status: "success",
                token,
                user_id: result[0].user_id,
                user_name: result[0].user_name,
                roleid: result[0].user_role,
            });
        });

    } catch (error) {
        console.error("DB Error:", error);
        return res.status(500).json({ status: "error", message: "Server error" });
    }
});

module.exports = router;
