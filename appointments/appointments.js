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


router.get(
    "/getallappointments",
    verifytoken.verifyToken,
    async (req, res) => {
        const query = `
      SELECT 
        appoint_id,
        appoint_clientname,
        appoint_clienttype,
        appoint_appointmentdate,
        appoint_staffname,
        appoint_status
      FROM appointments_tbl
      ORDER BY appoint_appointmentdate DESC
    `;

        try {
            const result = await dbconnect.query(query);

            return res.json({
                status: "Success",
                appointments: result || [],
            });
        } catch (err) {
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
