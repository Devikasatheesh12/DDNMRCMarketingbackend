const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router();

router.post("/addappointment", verifytoken.verifyToken, async (req, res) => {
    const {
        staff_id,
        staff_name,
        client_type,
        client_id,
        client_name,
        appointment_date,
        time_from,
        time_to,
        userid,
        assigned_userid,
        assigned_staffname
    } = req.body;

    if (
        !staff_id ||
        !staff_name ||
        client_type === undefined ||
        !client_id ||
        !client_name ||
        !appointment_date ||
        !time_from ||
        !time_to ||
        !userid ||
        !assigned_userid ||
        !assigned_staffname
    ) {
        return res.status(400).json({
            status: "fail",
            message: "Missing required fields",
        });
    }

    const query = `
        INSERT INTO appointments_tbl
        (
            appoint_userid,
            appoint_staffname,
            appoint_clienttype,
            appoint_clientautoid,
            appoint_clientname,       
            appoint_appointmentdate,
            appoint_timefrom,
            appoint_timeto,
            appoint_crtdby,
            appoint_assigneduserid,
            appoint_assignedstaffname
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
        await dbconnect.query(query, [
            staff_id,
            staff_name,
            client_type,
            client_id,
            client_name,
            appointment_date,
            time_from,
            time_to,
            userid,
            assigned_userid,
            assigned_staffname
        ]);

        return res.json({ status: "Success" });
    } catch (err) {
        return res.status(400).json({
            status: "fail",
            error: err.message,
        });
    }
});


// UPDATED: Get all appointments with role-based filtering
router.get(
    "/getallappointments",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            // Get user_id from the token (assuming verifyToken adds it to req.user)
            const userId = req.user?.user_id || req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    status: "Unauthorized",
                    message: "User ID not found in token",
                });
            }

            // Get user role and related information
            const userQuery = `
                SELECT 
                    u.user_role,
                    s.staff_region,
                    s.staff_area,
                    s.staff_id
                FROM user_table u
                LEFT JOIN staff_table s ON u.user_id = s.staff_userid
                WHERE u.user_id = ?
            `;

            const userResult = await dbconnect.query(userQuery, [userId]);

            if (!userResult || userResult.length === 0) {
                return res.status(404).json({
                    status: "Failed",
                    message: "User not found",
                });
            }

            const userRole = userResult[0].user_role;
            const staffRegion = userResult[0].staff_region;
            const staffArea = userResult[0].staff_area; // comma-separated values
            const staffId = userResult[0].staff_id;

            let query;
            let queryParams = [];

            // Role-based filtering
            if (userRole === 1 || userRole === 2) {
                // Admin (1) or Super Admin (2) - Show all appointments
                query = `
                    SELECT 
                        appoint_id,
                        appoint_clientname,
                        appoint_clienttype,
                        appoint_appointmentdate,
                        appoint_staffname,
                        appoint_status,
                        appoint_userid,
                        appoint_assigneduserid
                    FROM appointments_tbl
                    ORDER BY appoint_appointmentdate DESC
                `;
            } else if (userRole === 3) {
                // Regional Manager - Show appointments in their region
                query = `
                    SELECT DISTINCT
                        a.appoint_id,
                        a.appoint_clientname,
                        a.appoint_clienttype,
                        a.appoint_appointmentdate,
                        a.appoint_staffname,
                        a.appoint_status,
                        a.appoint_userid,
                        a.appoint_assigneduserid
                    FROM appointments_tbl a
                    INNER JOIN staff_table s ON a.appoint_userid = s.staff_id
                    WHERE s.staff_region = ?
                    ORDER BY a.appoint_appointmentdate DESC
                `;
                queryParams = [staffRegion];
            } else if (userRole === 4) {
                // Area Manager - Show appointments in their areas
                if (!staffArea) {
                    return res.json({
                        status: "Success",
                        appointments: [],
                    });
                }

                // Split comma-separated area IDs
                const areaIds = staffArea.split(',').map(id => id.trim()).filter(id => id);

                if (areaIds.length === 0) {
                    return res.json({
                        status: "Success",
                        appointments: [],
                    });
                }

                // Create placeholders for IN clause
                const placeholders = areaIds.map(() => '?').join(',');

                query = `
                    SELECT DISTINCT
                        a.appoint_id,
                        a.appoint_clientname,
                        a.appoint_clienttype,
                        a.appoint_appointmentdate,
                        a.appoint_staffname,
                        a.appoint_status,
                        a.appoint_userid,
                        a.appoint_assigneduserid
                    FROM appointments_tbl a
                    INNER JOIN staff_table s ON a.appoint_userid = s.staff_id
                    WHERE FIND_IN_SET(?, s.staff_area) > 0
                       OR s.staff_area REGEXP ?
                    ORDER BY a.appoint_appointmentdate DESC
                `;
                
                // Create regex pattern for matching any of the area IDs
                const regexPattern = areaIds.map(id => `(^|,)${id}(,|$)`).join('|');
                queryParams = [areaIds[0], regexPattern];

                // Alternative approach using multiple OR conditions
                const orConditions = areaIds.map(() => 'FIND_IN_SET(?, s.staff_area) > 0').join(' OR ');
                query = `
                    SELECT DISTINCT
                        a.appoint_id,
                        a.appoint_clientname,
                        a.appoint_clienttype,
                        a.appoint_appointmentdate,
                        a.appoint_staffname,
                        a.appoint_status,
                        a.appoint_userid,
                        a.appoint_assigneduserid
                    FROM appointments_tbl a
                    INNER JOIN staff_table s ON a.appoint_userid = s.staff_id
                    WHERE ${orConditions}
                    ORDER BY a.appoint_appointmentdate DESC
                `;
                queryParams = [...areaIds];
            } else if (userRole === 5) {
                // Field Staff - Show only their own appointments
                query = `
                    SELECT 
                        appoint_id,
                        appoint_clientname,
                        appoint_clienttype,
                        appoint_appointmentdate,
                        appoint_staffname,
                        appoint_status,
                        appoint_userid,
                        appoint_assigneduserid
                    FROM appointments_tbl
                    WHERE appoint_userid = ? OR appoint_assigneduserid = ?
                    ORDER BY appoint_appointmentdate DESC
                `;
                queryParams = [staffId, staffId];
            } else {
                // Unknown role - return empty array
                return res.json({
                    status: "Success",
                    appointments: [],
                });
            }

            const result = await dbconnect.query(query, queryParams);

            return res.json({
                status: "Success",
                appointments: result || [],
            });
        } catch (err) {
            console.error("Get appointments error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

/**
 * GET /appointment/getallappointments/:appoint_userid
 * Get all appointments for a specific user
 */
router.get(
    "/getallappointments/:appoint_userid",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { appoint_userid } = req.params;

            const query = `
                SELECT
                    appoint_id,
                    appoint_clientname,
                    appoint_clientaddress,
                    appoint_clienttype,
                    appoint_appointmentdate,
                    appoint_timefrom,
                    appoint_timeto,
                    appoint_assignedstaffname,
                    appoint_status,
                    appoint_latitude,
                    appoint_longitude
                FROM appointments_tbl
                WHERE appoint_userid = ?
                ORDER BY appoint_appointmentdate DESC
            `;

            const result = await dbconnect.query(query, [appoint_userid]);

            return res.json({
                status: "Success",
                appointments: result || [],
            });
        } catch (err) {
            console.error("Get appointments by user error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

/**
 * POST /appointment/updateappointmentstatus
 * Update appointment with follow-up details and status
 */
router.post(
    "/updateappointmentstatus",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const {
                appoint_id,
                appoint_followupdate,
                appoint_followuptimefrom,
                appoint_followuptimeto,
                appoint_update,
                appoint_status,
            } = req.body;

            if (!appoint_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Appointment ID is required",
                });
            }

            const query = `
                UPDATE appointments_tbl
                SET
                    appoint_followupdate = ?,
                    appoint_followuptimefrom = ?,
                    appoint_followuptimeto = ?,
                    appoint_update = ?,
                    appoint_status = ?
                WHERE appoint_id = ?
            `;

            const result = await dbconnect.query(query, [
                appoint_followupdate,
                appoint_followuptimefrom,
                appoint_followuptimeto,
                appoint_update,
                appoint_status,
                appoint_id,
            ]);

            if (!result || result.affectedRows === 0) {
                return res.json({
                    status: "Failed",
                    message: "No appointment updated",
                });
            }

            return res.json({
                status: "Success",
                message: "Appointment updated successfully",
            });
        } catch (err) {
            console.error("Update appointment status error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

// delete appointment
router.post(
    "/deleteappointment/:appointment_id",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { appointment_id } = req.params;

            if (!appointment_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Appointment ID is required",
                });
            }

            const query =
                "DELETE FROM appointments_tbl WHERE appoint_id = ?";

            const result = await dbconnect.query(query, [appointment_id]);

            if (result.affectedRows === 0) {
                return res.json({
                    status: "Not Found",
                    message: "Appointment not found",
                });
            }

            return res.json({
                status: "success",
                message: "Appointment deleted successfully",
            });
        } catch (error) {
            console.error("Delete appointment error:", error);
            return res.status(500).json({
                status: "Database Error",
                error: error.message,
            });
        }
    }
);


// Add this to your appointments.js backend file

router.post(
    "/updateappointment",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const {
                appoint_id,
                staff_id,
                staff_name,
                client_type,
                client_id,
                client_name,
                appointment_date,
                time_from,
                time_to,
                assigned_userid,
                assigned_staffname,
                updated_by
            } = req.body;

            if (!appoint_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Appointment ID is required",
                });
            }

            const query = `
                UPDATE appointments_tbl 
                SET 
                    appoint_userid = ?,
                    appoint_staffname = ?,
                    appoint_clienttype = ?,
                    appoint_clientautoid = ?,
                    appoint_clientname = ?,
                    appoint_appointmentdate = ?,
                    appoint_timefrom = ?,
                    appoint_timeto = ?,
                    appoint_assigneduserid = ?,
                    appoint_assignedstaffname = ?,
                    appoint_updby = ?
                WHERE appoint_id = ?
            `;

            const result = await dbconnect.query(query, [
                staff_id,
                staff_name,
                client_type,
                client_id,
                client_name,
                appointment_date,
                time_from,
                time_to,
                assigned_userid,
                assigned_staffname,
                updated_by,
                appoint_id
            ]);

            if (!result || result.affectedRows === 0) {
                return res.json({
                    status: "Failed",
                    message: "No record updated",
                });
            }

            return res.json({
                status: "updated",
                message: "Appointment updated successfully",
            });

        } catch (err) {
            console.error("Update appointment error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

// GET single appointment details
router.get(
    "/editappointment/:appoint_id",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { appoint_id } = req.params;

            if (!appoint_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Appointment ID is required",
                });
            }


            const query = `
                SELECT 
                    appoint_id,
                    appoint_userid AS staff_id,
                    appoint_staffname AS staff_name,
                    appoint_clienttype AS client_type,
                    appoint_clientautoid AS client_id,
                    appoint_clientname AS client_name,
                    appoint_appointmentdate AS appointment_date,
                    appoint_timefrom AS time_from,
                    appoint_timeto AS time_to,
                    appoint_assigneduserid AS assigned_userid,
                    appoint_assignedstaffname AS assigned_staffname
                FROM appointments_tbl 
                WHERE appoint_id = ?
            `;

            const result = await dbconnect.query(query, [appoint_id]);

            if (!result || result.length === 0) {
                return res.status(404).json({
                    status: "Failed",
                    message: "Appointment not found",
                    response: []
                });
            }

            return res.json({
                status: "success",
                response: result,
            });
        } catch (err) {
            console.error("Fetch appointment error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

router.get(
    "/bystaff/:staff_id",
    verifytoken.verifyToken,
    async (req, res) => {
        const { staff_id } = req.params;

        console.log("➡️ /bystaff API HIT");
        console.log("📌 staff_id from params:", staff_id);

        try {
            const query = `
        SELECT doctor_id, doctor_name
        FROM doctors_table
        WHERE doctor_servedby = ?
      `;

            console.log("🧾 SQL Query:", query);
            console.log("🧾 SQL Params:", [staff_id]);

            const result = await dbconnect.query(query, [staff_id]);

            console.log("✅ DB Result:", result);
            console.log("📊 Result length:", result?.length);

            return res.json({
                status: "Success",
                doctors: result || [],
            });
        } catch (err) {
            console.error("❌ Database Error:", err);

            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

// Add this route after the /bystaff/:staff_id route
router.get(
    "/hospitalbystaff/:staff_id",
    verifytoken.verifyToken,
    async (req, res) => {
        const { staff_id } = req.params;

        console.log("➡️ /hospitalbystaff API HIT");
        console.log("📌 staff_id from params:", staff_id);

        try {
            const query = `
                SELECT hosp_id, hosp_name
                FROM hospital_tbl
                WHERE hosp_servedby = ?
            `;

            console.log("🧾 SQL Query:", query);
            console.log("🧾 SQL Params:", [staff_id]);

            const result = await dbconnect.query(query, [staff_id]);

            console.log("✅ DB Result:", result);
            console.log("📊 Result length:", result?.length);

            return res.json({
                status: "Success",
                hospitals: result || [],
            });
        } catch (err) {
            console.error("❌ Database Error:", err);

            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

router.get(
    "/clinicbystaff/:staff_id",
    verifytoken.verifyToken,
    async (req, res) => {
        const { staff_id } = req.params;

        try {
            const query = `
                SELECT clinic_id, clinic_name
                FROM clinics_tbl
                WHERE clionic_servdby = ?
            `;

            const result = await dbconnect.query(query, [staff_id]);

            return res.json({
                status: "Success",
                clinics: result || [],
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