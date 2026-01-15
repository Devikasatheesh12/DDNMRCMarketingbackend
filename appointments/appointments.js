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
    "/getdoctorsbystaff/:staff_id",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { staff_id } = req.params;

            if (!staff_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Staff ID is required",
                });
            }

            
            const staffQuery = `
                SELECT staff_area 
                FROM staff_table 
                WHERE staff_id = ?
            `;

            const staffResult = await dbconnect.query(staffQuery, [staff_id]);

            if (!staffResult || staffResult.length === 0 || !staffResult[0].staff_area) {
                return res.json({
                    status: "Success",
                    doctors: [],
                });
            }

            const staffAreas = staffResult[0].staff_area;

            // Convert comma-separated areas to array and create placeholders
            const areaIds = staffAreas.split(',').map(id => id.trim()).filter(id => id);

            if (areaIds.length === 0) {
                return res.json({
                    status: "Success",
                    doctors: [],
                });
            }

            const placeholders = areaIds.map(() => '?').join(',');

            // Get doctors whose area is in the staff's assigned areas
            const doctorQuery = `
                SELECT doctor_id, doctor_name 
                FROM doctors_table
                WHERE doctor_area IN (${placeholders})
                ORDER BY doctor_name
            `;

            const doctors = await dbconnect.query(doctorQuery, areaIds);

            return res.json({
                status: "Success",
                doctors: doctors || [],
            });
        } catch (err) {
            console.error("Fetch doctors by staff error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);


router.get(
    "/gethospitalsbystaff/:staff_id",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { staff_id } = req.params;

            if (!staff_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Staff ID is required",
                });
            }

           
            const staffQuery = `
                SELECT staff_area 
                FROM staff_table 
                WHERE staff_id = ?
            `;

            const staffResult = await dbconnect.query(staffQuery, [staff_id]);

            if (!staffResult || staffResult.length === 0 || !staffResult[0].staff_area) {
                return res.json({
                    status: "Success",
                    hospitals: [],
                });
            }

            const staffAreas = staffResult[0].staff_area;

            
            const areaIds = staffAreas.split(',').map(id => id.trim()).filter(id => id);

            if (areaIds.length === 0) {
                return res.json({
                    status: "Success",
                    hospitals: [],
                });
            }

            const placeholders = areaIds.map(() => '?').join(',');

            
            const hospitalQuery = `
                SELECT hosp_id, hosp_name 
                FROM hospital_tbl 
                WHERE hosp_area IN (${placeholders})
                ORDER BY hosp_name
            `;

            const hospitals = await dbconnect.query(hospitalQuery, areaIds);

            return res.json({
                status: "Success",
                hospitals: hospitals || [],
            });
        } catch (err) {
            console.error("Fetch hospitals by staff error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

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

module.exports = router;
