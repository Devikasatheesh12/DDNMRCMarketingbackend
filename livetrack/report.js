import express from "express";
import dbconnect from "../dbconnection.js";
import verifytoken from "../tokenverify.js";

const router = express.Router();

router.get("/getstaffs", verifytoken.verifyToken, async (req, res) => {
    try {
        const userId = req.user?.user_id || req.user?.id;

        if (!userId) {
            return res.status(401).json({
                status: "Unauthorized",
                message: "User ID not found in token",
            });
        }

        // Get role of the logged-in user
        const userResult = await dbconnect.query(
            `SELECT user_role FROM user_table WHERE user_id = ?`,
            [userId]
        );

        if (!userResult || userResult.length === 0) {
            return res.status(404).json({
                status: "Failed",
                message: "User not found",
            });
        }

        const userRole = userResult[0].user_role;

        let staffs = [];

        if (userRole === 1 || userRole === 2) {
            // Admin / Super Admin — show all active staff
            staffs = await dbconnect.query(
                `SELECT 
                    staff_id,
                    staff_name,
                    staff_email,
                    staff_phone,
                    staff_region,
                    staff_area,
                    staff_status
                FROM staff_table
                WHERE staff_status = 1
                ORDER BY staff_name ASC`
            );

        } else if (userRole === 3) {
            // Region Manager — find regions they manage, then return staff in those regions
            const regions = await dbconnect.query(
                `SELECT region_id FROM region_tbl WHERE region_manager = ?`,
                [userId]
            );

            if (!regions || regions.length === 0) {
                return res.json({ status: "Success", staffs: [] });
            }

            const regionIds = regions.map((r) => r.region_id);
            const placeholders = regionIds.map(() => "?").join(",");

            staffs = await dbconnect.query(
                `SELECT 
                    staff_id,
                    staff_name,
                    staff_email,
                    staff_phone,
                    staff_region,
                    staff_area,
                    staff_status
                FROM staff_table
                WHERE staff_status = 1
                  AND staff_region IN (${placeholders})
                ORDER BY staff_name ASC`,
                regionIds
            );

        } else if (userRole === 4) {
            // Area Manager — find areas they manage, then return staff whose staff_area
            const areas = await dbconnect.query(
                `SELECT area_id FROM area_tbl WHERE area_manager = ?`,
                [userId]
            );

            if (!areas || areas.length === 0) {
                return res.json({ status: "Success", staffs: [] });
            }

            const areaIdSet = new Set(areas.map((a) => String(a.area_id)));

            // Fetch all active staff and filter in JS based on comma-separated staff_area
            const allStaffs = await dbconnect.query(
                `SELECT 
                    staff_id,
                    staff_name,
                    staff_email,
                    staff_phone,
                    staff_region,
                    staff_area,
                    staff_status
                FROM staff_table
                WHERE staff_status = 1
                ORDER BY staff_name ASC`
            );

            staffs = allStaffs.filter((staff) => {
                if (!staff.staff_area) return false;
                const staffAreas = staff.staff_area.split(",").map((id) => id.trim());
                return staffAreas.some((id) => areaIdSet.has(id));
            });

        } else if (userRole === 5) {
            // Field Staff — show only their own record
            staffs = await dbconnect.query(
                `SELECT 
                    staff_id,
                    staff_name,
                    staff_email,
                    staff_phone,
                    staff_region,
                    staff_area,
                    staff_status
                FROM staff_table
                WHERE staff_status = 1
                  AND staff_userid = ?`,
                [userId]
            );

        } else {
            return res.json({ status: "Success", staffs: [] });
        }

        return res.json({
            status: "Success",
            staffs: staffs,
        });

    } catch (err) {
        console.error("Get staffs error:", err);
        return res.status(500).json({
            status: "Error",
            message: "Database error",
        });
    }
});

export default router;