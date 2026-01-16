const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router()

// router.post(
//     "/addarea",
//     verifytoken.verifyToken,
//     async (req, res) => {
//         try {
//             const { area_name, polygon, userid } = req.body;

//             if (!area_name || !polygon || polygon.length === 0 || !userid) {
//                 return res.json({
//                     status: "Failed",
//                     message: "Area name, polygon, and user id are required",
//                 });
//             }

//             const query = `
//                 INSERT INTO area_tbl (area_name, area_polygon, area_crtdby)
//                 VALUES (?, ?, ?)
//             `;

//             const result = await dbconnect.query(query, [
//                 area_name,
//                 JSON.stringify(polygon),
//                 userid,
//             ]);

//             return res.json({
//                 status: "Success",
//                 area_id: result.insertId,
//             });
//         } catch (err) {
//             console.error("Add area error:", err);
//             return res.status(500).json({
//                 status: "Error",
//                 message: "Database error",
//             });
//         }
//     }
// );

const turf = require("@turf/turf");

router.post("/addarea", verifytoken.verifyToken, async (req, res) => {
    try {
        const { area_name, polygon, userid } = req.body;

        // Convert new polygon to Turf format
        const newPolyCoords = polygon.map(p => [p.lng, p.lat]);
        newPolyCoords.push(newPolyCoords[0]); 

        const newPolygon = turf.polygon([newPolyCoords]);

        const existingAreas = await dbconnect.query(
            "SELECT area_name, area_polygon FROM area_tbl"
        );

        for (const area of existingAreas) {
            const existingCoords = JSON.parse(area.area_polygon)
                .map(p => [p.lng, p.lat]);

            existingCoords.push(existingCoords[0]);

            const existingPolygon = turf.polygon([existingCoords]);

            //OVERLAP CHECK
            if (turf.booleanIntersects(newPolygon, existingPolygon)) {
                return res.json({
                    status: "Failed",
                    message: `This area overlaps with existing area: ${area.area_name}`,
                });
            }
        }
        await dbconnect.query(
            `INSERT INTO area_tbl (area_name, area_polygon, area_crtdby)
             VALUES (?, ?, ?)`,
            [area_name, JSON.stringify(polygon), userid]
        );

        res.json({ status: "Success" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ status: "Error", message: "Server error" });
    }
});

router.get(
    "/getareas",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const query = `
                SELECT area_id, area_name, area_polygon
                FROM area_tbl
                ORDER BY area_id DESC
            `;

            const areas = await dbconnect.query(query);

            return res.json({
                status: "Success",
                areas: areas,
            });
        } catch (err) {
            console.error("Get areas error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);

router.post(
    "/deletearea/:area_id",
    verifytoken.verifyToken,
    async (req, res) => {
        const { area_id } = req.params;

        try {
           
            const checkQuery = `
                SELECT area_id 
                FROM area_tbl 
                WHERE area_id = ?
            `;
            const checkResult = await dbconnect.query(checkQuery, [area_id]);

            if (checkResult.length === 0) {
                return res.json({
                    status: "Not Found",
                    message: "Area not found",
                });
            }

            
            const deleteQuery = `
                DELETE FROM area_tbl 
                WHERE area_id = ?
            `;
            await dbconnect.query(deleteQuery, [area_id]);

            return res.json({
                status: "success",
                message: "Area deleted successfully",
            });
        } catch (err) {
            console.error("Delete area error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);

module.exports = router;