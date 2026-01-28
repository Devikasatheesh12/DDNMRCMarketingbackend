const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");
let turf;

async function loadTurf() {
    if (!turf) {
        turf = await import("@turf/turf");
    }
}


const router = express.Router();


router.post("/addarea", verifytoken.verifyToken, async (req, res) => {
    try {
        await loadTurf(); // 🔴 VERY IMPORTANT

        const { area_name, region_id, polygon, userid } = req.body;

        if (!area_name || !region_id || !polygon || polygon.length === 0 || !userid) {
            return res.json({
                status: "Failed",
                message: "Area name, region, polygon, and user id are required",
            });
        }

        const regionCheck = await dbconnect.query(
            "SELECT region_id, region_name, region_polygon FROM region_tbl WHERE region_id = ?",
            [region_id]
        );

        if (regionCheck.length === 0) {
            return res.json({
                status: "Failed",
                message: "Selected region does not exist",
            });
        }

        // NEW AREA POLYGON
        const newPolyCoords = polygon.map(p => [p.lng, p.lat]);
        newPolyCoords.push(newPolyCoords[0]);
        const newPolygon = turf.polygon([newPolyCoords]);

        // REGION POLYGON
        const regionData = regionCheck[0];
        const regionCoords = JSON.parse(regionData.region_polygon)
            .map(p => [p.lng, p.lat]);
        regionCoords.push(regionCoords[0]);
        const regionPolygon = turf.polygon([regionCoords]);

        // AREA MUST BE WITHIN REGION
        if (!turf.booleanWithin(newPolygon, regionPolygon)) {
            return res.json({
                status: "Failed",
                message: `This area must be drawn completely within the "${regionData.region_name}" region`,
            });
        }

        // OVERLAP CHECK
        const existingAreas = await dbconnect.query(
            "SELECT area_name, area_polygon FROM area_tbl"
        );

        for (const area of existingAreas) {
            const existingCoords = JSON.parse(area.area_polygon)
                .map(p => [p.lng, p.lat]);
            existingCoords.push(existingCoords[0]);

            const existingPolygon = turf.polygon([existingCoords]);

            if (turf.booleanIntersects(newPolygon, existingPolygon)) {
                return res.json({
                    status: "Failed",
                    message: `This area overlaps with existing area: ${area.area_name}`,
                });
            }
        }

        // INSERT
        await dbconnect.query(
            `INSERT INTO area_tbl (area_name, aregion_id, area_polygon, area_crtdby)
             VALUES (?, ?, ?, ?)`,
            [area_name, region_id, JSON.stringify(polygon), userid]
        );

        res.json({ status: "Success" });

    } catch (err) {
        console.error("Add area error:", err);
        res.status(500).json({ status: "Error", message: "Server error" });
    }
});



router.get(
    "/getareas",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const query = `
        SELECT 
          a.area_id,
          a.area_name,
          a.area_polygon,
          a.aregion_id,
          r.region_name,

          a.area_manager,
          u.user_name AS area_manager_name

        FROM area_tbl a
        LEFT JOIN region_tbl r
          ON r.region_id = a.aregion_id
        LEFT JOIN user_table u
          ON u.user_id = a.area_manager

        ORDER BY a.area_name ASC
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




// router.get("/getareasbyregion/:region_id", verifytoken.verifyToken, async (req, res) => {
//     const { region_id } = req.params;

//     try {
//         const query = `
//             SELECT 
//                 a.area_id, 
//                 a.area_name, 
//                 a.area_polygon,
//                 a.aregion_id,
//                 r.region_name
//             FROM area_tbl a
//             LEFT JOIN region_tbl r ON a.aregion_id = r.region_id
//             WHERE a.region_id = ?
//             ORDER BY a.area_name ASC
//         `;

//         const areas = await dbconnect.query(query, [region_id]);

//         return res.json({
//             status: "Success",
//             areas: areas,
//         });
//     } catch (err) {
//         console.error("Get areas by region error:", err);
//         return res.status(500).json({
//             status: "Error",
//             message: "Database error",
//         });
//     }
// });

/**
 * POST /area/deletearea/:area_id
 * Delete an area
 */
router.post("/deletearea/:area_id", verifytoken.verifyToken, async (req, res) => {
    const { area_id } = req.params;

    try {
        // Check if area exists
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

        // Delete the area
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
});

router.get(
    "/area-managers",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const query = `
        SELECT u.user_id, u.user_name
        FROM user_table u
        JOIN roles_table r ON r.role_id = u.user_role
        WHERE LOWER(r.role_name) = 'area manager'
          AND u.user_status = 1
        ORDER BY u.user_name ASC
      `;

            const result = await dbconnect.query(query);

            return res.json({
                status: "Success",
                managers: result,
            });
        } catch (err) {
            console.error(err);
            return res.status(500).json({ status: "Error" });
        }
    }
);

router.post(
    "/assign-manager",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { area_id, manager_id } = req.body;

            if (!area_id || !manager_id) {
                return res.status(400).json({
                    status: "Error",
                    message: "area_id and manager_id are required",
                });
            }


            const checkAreaQuery = `
        SELECT area_id
        FROM area_tbl
        WHERE area_id = ?
      `;
            const areaResult = await dbconnect.query(checkAreaQuery, [area_id]);

            if (areaResult.length === 0) {
                return res.status(404).json({
                    status: "Error",
                    message: "Area not found",
                });
            }


            const checkManagerQuery = `
        SELECT u.user_id
        FROM user_table u
        JOIN roles_table r ON r.role_id = u.user_role
        WHERE u.user_id = ?
          AND LOWER(r.role_name) = 'area manager'
          AND u.user_status = 1
      `;
            const managerResult = await dbconnect.query(checkManagerQuery, [manager_id]);

            if (managerResult.length === 0) {
                return res.status(400).json({
                    status: "Error",
                    message: "Invalid manager ID or user is not an Area Manager",
                });
            }


            const updateQuery = `
        UPDATE area_tbl
        SET area_manager = ?
        WHERE area_id = ?
      `;
            const updateResult = await dbconnect.query(updateQuery, [
                manager_id,
                area_id,
            ]);

            if (updateResult.affectedRows === 0) {
                return res.status(400).json({
                    status: "Error",
                    message: "Failed to assign area manager. Please check area_id.",
                });
            }

            return res.json({
                status: "Success",
                message: "Area Manager assigned successfully",
            });
        } catch (err) {
            console.error("Assign area manager error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);

module.exports = router;