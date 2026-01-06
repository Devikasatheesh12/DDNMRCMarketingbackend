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
        client_name,              // ✅ ADD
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
        !client_name ||           // ✅ VALIDATE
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
            appoint_clientname,         -- ✅ ADD COLUMN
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
            client_name,             // ✅ INSERT VALUE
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


module.exports = router;
