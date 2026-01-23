const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");
const turf = require("@turf/turf");

const router = express.Router();

/**
 * POST /region/addregion
 * Add a new region with polygon
 */
router.post("/addregion", verifytoken.verifyToken, async (req, res) => {
    try {
        const { region_name, polygon, userid } = req.body;

        if (!region_name || !polygon || polygon.length === 0 || !userid) {
            return res.json({
                status: "Failed",
                message: "Region name, polygon, and user id are required",
            });
        }

        // Convert new polygon to Turf format
        const newPolyCoords = polygon.map(p => [p.lng, p.lat]);
        newPolyCoords.push(newPolyCoords[0]);
        const newPolygon = turf.polygon([newPolyCoords]);

        // Get existing regions for overlap check
        const existingRegions = await dbconnect.query(
            "SELECT region_name, region_polygon FROM region_tbl"
        );

        // Check for overlaps
        for (const region of existingRegions) {
            const existingCoords = JSON.parse(region.region_polygon)
                .map(p => [p.lng, p.lat]);
            existingCoords.push(existingCoords[0]);
            const existingPolygon = turf.polygon([existingCoords]);

            // OVERLAP CHECK
            if (turf.booleanIntersects(newPolygon, existingPolygon)) {
                return res.json({
                    status: "Failed",
                    message: `This region overlaps with existing region: ${region.region_name}`,
                });
            }
        }

        // Insert new region
        await dbconnect.query(
            `INSERT INTO region_tbl (region_name, region_polygon, region_crtdby)
             VALUES (?, ?, ?)`,
            [region_name, JSON.stringify(polygon), userid]
        );

        res.json({ status: "Success" });

    } catch (err) {
        console.error("Add region error:", err);
        res.status(500).json({ status: "Error", message: "Server error" });
    }
});

/**
 * GET /region/getregions
 * Fetch all regions
 */
router.get(
    "/getregions",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const query = `
        SELECT 
          r.region_id,
          r.region_name,
          r.region_polygon,
          r.region_manager,
          u.user_name AS region_manager_name
        FROM region_tbl r
        LEFT JOIN user_table u
          ON u.user_id = r.region_manager
        ORDER BY r.region_name ASC
      `;

            const regions = await dbconnect.query(query);

            return res.json({
                status: "Success",
                regions: regions,
            });
        } catch (err) {
            console.error("Get regions error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);


/**
 * POST /region/deleteregion/:region_id
 * Delete a region
 */
router.post("/deleteregion/:region_id", verifytoken.verifyToken, async (req, res) => {
    const { region_id } = req.params;

    try {
        // Check if region exists
        const checkQuery = `
            SELECT region_id 
            FROM region_tbl 
            WHERE region_id = ?
        `;
        const checkResult = await dbconnect.query(checkQuery, [region_id]);

        if (checkResult.length === 0) {
            return res.json({
                status: "Not Found",
                message: "Region not found",
            });
        }

        // Check if any areas exist under this region
        const areaCheckQuery = `
            SELECT COUNT(*) as count 
            FROM area_tbl 
            WHERE aregion_id = ?
        `;
        const areaCheck = await dbconnect.query(areaCheckQuery, [region_id]);

        if (areaCheck[0].count > 0) {
            return res.json({
                status: "Failed",
                message: "Cannot delete region. Areas exist under this region.",
            });
        }

        // Delete the region
        const deleteQuery = `
            DELETE FROM region_tbl 
            WHERE region_id = ?
        `;
        await dbconnect.query(deleteQuery, [region_id]);

        return res.json({
            status: "success",
            message: "Region deleted successfully",
        });
    } catch (err) {
        console.error("Delete region error:", err);
        return res.status(500).json({
            status: "Error",
            message: "Database error",
        });
    }
});

router.get(
    "/regional-managers",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const query = `
        SELECT 
          u.user_id,
          u.user_name
        FROM user_table u
        INNER JOIN roles_table r 
          ON r.role_id = u.user_role
        WHERE r.role_name = 'REGIONAL MANAGER'
          AND u.user_status = 1
        ORDER BY u.user_name ASC
      `;

            const result = await dbconnect.query(query);

            return res.json({
                status: "Success",
                managers: result,
            });
        } catch (err) {
            console.error("Fetch regional managers error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);

router.post(
    "/assign-manager",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { region_id, manager_id } = req.body;

            if (!region_id || !manager_id) {
                return res.status(400).json({
                    status: "Error",
                    message: "region_id and manager_id are required",
                });
            }

            /* 1. Check if region exists */
            const checkRegionQuery = `
        SELECT region_id 
        FROM region_tbl 
        WHERE region_id = ?
      `;
            const regionResult = await dbconnect.query(checkRegionQuery, [region_id]);

            if (regionResult.length === 0) {
                return res.status(404).json({
                    status: "Error",
                    message: "Region not found",
                });
            }

            /* 2. Check if user is a valid Regional Manager */
            const checkManagerQuery = `
        SELECT 
          u.user_id
        FROM user_table u
        INNER JOIN roles_table r 
          ON r.role_id = u.user_role
        WHERE u.user_id = ?
          AND r.role_name = 'REGIONAL MANAGER'
          AND u.user_status = 1
      `;
            const managerResult = await dbconnect.query(checkManagerQuery, [manager_id]);

            if (managerResult.length === 0) {
                return res.status(400).json({
                    status: "Error",
                    message: "Invalid manager ID or user is not a Regional Manager",
                });
            }

            /* 3. Assign manager to region */
            const updateQuery = `
        UPDATE region_tbl
        SET region_manager = ?
        WHERE region_id = ?
      `;
            const updateResult = await dbconnect.query(updateQuery, [
                manager_id,
                region_id,
            ]);

            if (updateResult.affectedRows === 0) {
                return res.status(400).json({
                    status: "Error",
                    message: "Failed to assign manager. Please check region_id.",
                });
            }

            return res.json({
                status: "Success",
                message: "Regional Manager assigned successfully",
            });
        } catch (err) {
            console.error("Assign regional manager error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);

module.exports = router;