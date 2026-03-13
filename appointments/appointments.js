import express from "express";
import dbconnect from "../dbconnection.js";
import verifytoken from "../tokenverify.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPORT_DIR = path.join(process.cwd(), "uploads", "reports");


const router = express.Router();


const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(process.cwd(), "uploads/reports");
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext);
        const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, `${name}-${unique}${ext}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
});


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

            const APPOINT_COLUMNS = `
                a.appoint_id,
                a.appoint_clientname,
                a.appoint_clienttype,
                a.appoint_appointmentdate,
                a.appoint_staffname,
                a.appoint_status,
                a.appoint_userid,
                a.appoint_report,
                a.appoint_assigneduserid,
                a.appointapproval_status
            `;

            let appointments = [];

            if (userRole === 1 || userRole === 2) {
                // Admin / Super Admin — all appointments
                appointments = await dbconnect.query(
                    `SELECT 
                        appoint_id,
                        appoint_clientname,
                        appoint_clienttype,
                        appoint_appointmentdate,
                        appoint_staffname,
                        appoint_status,
                        appoint_userid,
                        appoint_report,
                        appoint_assigneduserid,
                        appointapproval_status
                    FROM appointments_tbl
                    ORDER BY appoint_appointmentdate DESC`
                );

            } else if (userRole === 3) {
                // Region Manager — look up their regions from region_tbl, then filter by staff_region
                const regions = await dbconnect.query(
                    `SELECT region_id FROM region_tbl WHERE region_manager = ?`,
                    [userId]
                );

                if (!regions || regions.length === 0) {
                    return res.json({ status: "Success", appointments: [] });
                }

                const regionIds = regions.map((r) => r.region_id);
                const placeholders = regionIds.map(() => "?").join(",");

                appointments = await dbconnect.query(
                    `SELECT DISTINCT ${APPOINT_COLUMNS}
                    FROM appointments_tbl a
                    INNER JOIN staff_table s ON a.appoint_userid = s.staff_id
                    WHERE s.staff_region IN (${placeholders})
                    ORDER BY a.appoint_appointmentdate DESC`,
                    regionIds
                );

            } else if (userRole === 4) {
                // Area Manager — look up their areas from area_tbl, then filter staff by staff_area
                const areas = await dbconnect.query(
                    `SELECT area_id FROM area_tbl WHERE area_manager = ?`,
                    [userId]
                );

                if (!areas || areas.length === 0) {
                    return res.json({ status: "Success", appointments: [] });
                }

                const areaIdSet = new Set(areas.map((a) => String(a.area_id)));

                const orConditions = [...areaIdSet]
                    .map(() => "FIND_IN_SET(?, s.staff_area) > 0")
                    .join(" OR ");

                appointments = await dbconnect.query(
                    `SELECT DISTINCT ${APPOINT_COLUMNS}
                    FROM appointments_tbl a
                    INNER JOIN staff_table s ON a.appoint_userid = s.staff_id
                    WHERE ${orConditions}
                    ORDER BY a.appoint_appointmentdate DESC`,
                    [...areaIdSet]
                );

            } else if (userRole === 5) {
                // Field Staff — only their own appointments
                const staffResult = await dbconnect.query(
                    `SELECT staff_id FROM staff_table WHERE staff_userid = ?`,
                    [userId]
                );

                if (!staffResult || staffResult.length === 0) {
                    return res.json({ status: "Success", appointments: [] });
                }

                const staffId = staffResult[0].staff_id;

                appointments = await dbconnect.query(
                    `SELECT 
                        appoint_id,
                        appoint_clientname,
                        appoint_clienttype,
                        appoint_appointmentdate,
                        appoint_staffname,
                        appoint_status,
                        appoint_userid,
                        appoint_report,
                        appoint_assigneduserid,
                        appointapproval_status
                    FROM appointments_tbl
                    WHERE appoint_userid = ? OR appoint_assigneduserid = ?
                    ORDER BY appoint_appointmentdate DESC`,
                    [staffId, staffId]
                );

            } else {
                // Other roles — no access
                return res.json({ status: "Success", appointments: [] });
            }

            return res.json({
                status: "Success",
                appointments: appointments || [],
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

// Upload report endpoint
router.post(
    "/uploadreport",
    verifytoken.verifyToken,
    upload.single("report"),
    async (req, res) => {
        try {
            const { appoint_id, notes } = req.body;

            if (!appoint_id) {
                if (req.file) fs.unlinkSync(req.file.path);
                return res.status(400).json({
                    status: "error",
                    message: "Appointment ID is required",
                });
            }

            // get old report + rejected report filenames
            const check = await dbconnect.query(
                "SELECT appoint_report, appointrej_report FROM appointments_tbl WHERE appoint_id = ?",
                [appoint_id]
            );

            if (!check.length) {
                if (req.file) fs.unlinkSync(req.file.path);
                return res.status(404).json({
                    status: "error",
                    message: "Appointment not found",
                });
            }

            const oldFileName = check[0].appoint_report;
            const rejectedFileName = check[0].appointrej_report; // must never be deleted

            // 🔹 CASE 1: NEW FILE UPLOADED
            if (req.file) {
                // Only delete old file if it is NOT the same as the preserved rejected file
                if (oldFileName && oldFileName !== rejectedFileName) {
                    const oldPath = path.join(REPORT_DIR, oldFileName);
                    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
                }

                const fileName = req.file.filename;

                await dbconnect.query(
                    `UPDATE appointments_tbl
                     SET appoint_report = ?, appoint_notes = ?, appoint_reportdate = CURDATE(), appointapproval_status = 0
                     WHERE appoint_id = ?`,
                    [fileName, notes || "", appoint_id]
                );

                return res.json({
                    status: "success",
                    message: "Report uploaded successfully",
                });
            }

            // 🔹 CASE 2: ONLY NOTES UPDATE
            await dbconnect.query(
                "UPDATE appointments_tbl SET appoint_notes = ? WHERE appoint_id = ?",
                [notes || "", appoint_id]
            );

            return res.json({
                status: "success",
                message: "Notes updated successfully",
            });
        } catch (err) {
            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }

            return res.status(500).json({
                status: "error",
                error: err.message,
            });
        }
    }
);



// Get existing report for an appointment
router.get(
    "/getreport/:appoint_id",
    verifytoken.verifyToken,
    async (req, res) => {
        const { appoint_id } = req.params;

        const result = await dbconnect.query(
            `SELECT
                appoint_report,
                appoint_notes,
                appoint_reportdate,
                appointrej_report,
                appointrej_notes,
                appointapproval_status,
                appointapproved_on
             FROM appointments_tbl WHERE appoint_id = ?`,
            [appoint_id]
        );

        if (!result.length) {
            return res.status(404).json({ status: "error", message: "Not found" });
        }

        const r = result[0];
        // appointrej_report exists = there is a previously rejected report to show
        const hasRejectedReport = !!r.appointrej_report;

        return res.json({
            status: "success",
            report: r.appoint_report ? {
                filename: r.appoint_report,
                report_url: `/reports/${r.appoint_report}`,
                notes: r.appoint_notes || "",
                uploaded_date: r.appoint_reportdate,
            } : null,
            // rejection info — always at top level, regardless of current status
            // (status 0 = re-submitted for review but rejected report still exists)
            rejected_report: hasRejectedReport ? r.appointrej_report : null,
            rejection_note: hasRejectedReport ? (r.appointrej_notes || "") : "",
            rejected_on: hasRejectedReport ? r.appointapproved_on : null,
        });
    }
);


// DOWNLOAD REPORT
router.get(
    "/downloadreport/:appoint_id",
    verifytoken.verifyToken,
    async (req, res) => {
        const { appoint_id } = req.params;

        const result = await dbconnect.query(
            "SELECT appoint_report FROM appointments_tbl WHERE appoint_id = ?",
            [appoint_id]
        );

        if (!result.length || !result[0].appoint_report) {
            return res.status(404).json({ message: "Report not found" });
        }

        const fileName = result[0].appoint_report;
        const filePath = path.join(REPORT_DIR, fileName);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: "File missing" });
        }

        res.sendFile(filePath);
    }
);

router.post(
    "/approveappointment",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { appoint_id, roleid } = req.body;

            // Validation
            if (!appoint_id) {
                return res.status(400).json({
                    status: "error",
                    message: "Appointment ID is required",
                });
            }

            if (!roleid) {
                return res.status(400).json({
                    status: "error",
                    message: "Approver role ID is required",
                });
            }

            // Check if appointment exists
            const checkQuery = "SELECT appoint_id FROM appointments_tbl WHERE appoint_id = ?";
            const checkResult = await dbconnect.query(checkQuery, [appoint_id]);

            if (!checkResult.length) {
                return res.status(404).json({
                    status: "error",
                    message: "Appointment not found",
                });
            }

            // Update appointment approval
            const updateQuery = `
                UPDATE appointments_tbl 
                SET 
                    appointapproval_status = 1,
                    appointapproval_by = ?,
                    appointapproved_on = NOW()
                WHERE appoint_id = ?
            `;

            await dbconnect.query(updateQuery, [roleid, appoint_id]);

            // Success response
            return res.status(200).json({
                status: "success",
                message: "Appointment approved successfully",
                data: {
                    appoint_id: appoint_id,
                    approved_by: roleid,
                },
            });

        } catch (error) {
            console.error("Appointment approval error:", error);
            return res.status(500).json({
                status: "error",
                message: "Internal server error while approving appointment",
                error: error.message,
            });
        }
    }
);


// REJECT APPOINTMENT
router.post(
    "/rejectappointment",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { appoint_id, roleid, rejection_note } = req.body;

            if (!appoint_id) {
                return res.status(400).json({ status: "error", message: "Appointment ID is required" });
            }
            if (!roleid) {
                return res.status(400).json({ status: "error", message: "Rejector role ID is required" });
            }
            if (!rejection_note || !rejection_note.trim()) {
                return res.status(400).json({ status: "error", message: "Rejection note is required" });
            }

            // Fetch current report filename to snapshot into appointrej_report
            const checkResult = await dbconnect.query(
                "SELECT appoint_id, appoint_report FROM appointments_tbl WHERE appoint_id = ?",
                [appoint_id]
            );

            if (!checkResult.length) {
                return res.status(404).json({ status: "error", message: "Appointment not found" });
            }

            const currentReport = checkResult[0].appoint_report || null;

            await dbconnect.query(
                `UPDATE appointments_tbl
                 SET
                     appointapproval_status = 2,
                     appointapproval_by     = ?,
                     appointapproved_on     = NOW(),
                     appointrej_notes       = ?,
                     appointrej_report      = ?
                 WHERE appoint_id = ?`,
                [roleid, rejection_note.trim(), currentReport, appoint_id]
            );

            return res.status(200).json({
                status: "success",
                message: "Appointment rejected successfully",
                data: { appoint_id, rejected_by: roleid },
            });

        } catch (error) {
            console.error("Appointment rejection error:", error);
            return res.status(500).json({
                status: "error",
                message: "Internal server error while rejecting appointment",
                error: error.message,
            });
        }
    }
);

router.get("/getbystaff/:staffId", verifytoken.verifyToken, async (req, res) => {
    try {
        const { staffId } = req.params;
        const { date } = req.query;

        if (!staffId) {
            return res.status(400).json({
                status: "Error",
                message: "Staff ID is required",
            });
        }

        let query = `
            SELECT
                appoint_id,
                appoint_userid,
                appoint_clientname,
                appoint_timefrom,
                appoint_timeto,
                appoint_appointmentdate,
                appoint_followupdate,
                appoint_followuptimefrom,
                appoint_followuptimeto
            FROM appointments_tbl
            WHERE appoint_userid = ?
        `;
        const params = [staffId];

        if (date) {
            query += ` AND DATE(appoint_appointmentdate) = ?`;
            params.push(date);
        }

        query += ` ORDER BY appoint_appointmentdate ASC`;

        const results = await dbconnect.query(query, params);

        return res.status(200).json({
            status: "Success",
            count: results.length,
            data: results,
        });

    } catch (error) {
        console.error("Error fetching appointments:", error);
        return res.status(500).json({
            status: "Error",
            message: "Failed to fetch appointments",
            error: error.message,
        });
    }
});

// SERVE the file stored in appointrej_report (the previously rejected file)
router.get(
    "/viewrejectedreport/:appoint_id",
    verifytoken.verifyToken,         
    async (req, res) => {
        try {
            const { appoint_id } = req.params;
            const result = await dbconnect.query(
                "SELECT appointrej_report FROM appointments_tbl WHERE appoint_id = ?",
                [appoint_id]
            );
            if (!result.length || !result[0].appointrej_report) {
                return res.status(404).json({ message: "No rejected report found" });
            }
            const filePath = path.join(REPORT_DIR, result[0].appointrej_report);
            if (!fs.existsSync(filePath)) {
                return res.status(404).json({ message: "Rejected report file missing from server" });
            }
            res.sendFile(filePath);
        } catch (err) {
            return res.status(500).json({ status: "error", error: err.message });
        }
    }
);

export default router;