const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router()

router.post(
    "/addarea",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { area_name, polygon, userid } = req.body;

            if (!area_name || !polygon || polygon.length === 0 || !userid) {
                return res.json({
                    status: "Failed",
                    message: "Area name, polygon, and user id are required",
                });
            }

            const query = `
                INSERT INTO area_tbl (area_name, area_polygon, area_crtdby)
                VALUES (?, ?, ?)
            `;

            const result = await dbconnect.query(query, [
                area_name,
                JSON.stringify(polygon),
                userid,
            ]);

            return res.json({
                status: "Success",
                area_id: result.insertId,
            });
        } catch (err) {
            console.error("Add area error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);


module.exports = router;