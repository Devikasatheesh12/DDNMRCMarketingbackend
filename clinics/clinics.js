const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router();

router.get("/findallclinics", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT clinic_id, clinic_name
    FROM clinics_tbl
    WHERE clinic_status = 1
    ORDER BY clinic_name
  `;

    try {
        const result = await dbconnect.query(query);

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
});

router.get("/findallactiveclinics", verifytoken.verifyToken, async (req, res) => {
    const query = `
        SELECT
            c.clinic_id,
            c.clinic_name,
            c.clinic_code,
            c.clinic_contact,
            c.clinic_address,
            c.clinic_pin,
            c.clinic_coord,
            c.clinic_email,
            c.clinic_website,

            co.cntry_name,
            s.state_name,
            d.district_name,
            
            c.clionic_servdby,
            st.staff_name

        FROM clinics_tbl c
        LEFT JOIN countries_tbl co
            ON c.clinic_cntry = co.cntry_id
        LEFT JOIN states_tbl s 
            ON c.clinic_state = s.state_id
        LEFT JOIN districts_tbl d 
            ON c.clinic_district = d.district_id
        LEFT JOIN staff_table st
            ON c.clionic_servdby = st.staff_id
        WHERE c.clinic_status = 1
        ORDER BY c.clinic_name ASC
    `;
    try {
        const result = await dbconnect.query(query);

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
});

router.post("/addclinic", verifytoken.verifyToken, async (req, res) => {
    const {
        clinic_name,
        clinic_code,
        contact,
        country,
        state,
        district,
        address,
        pincode,
        coordinates,
        email,
        website,
        userid,
        introby,
        clinic_servedby
    } = req.body;

    if (
        !clinic_name ||
        !clinic_code ||
        !contact ||
        !country ||
        !state ||
        !district ||
        !address ||
        !pincode ||
        !coordinates ||
        !userid ||
        !introby
    ) {
        return res.status(400).json({
            status: "fail",
            message: "Missing required fields",
        });
    }

    const query = `
        INSERT INTO clinics_tbl
        (
            clinic_name,
            clinic_code,
            clinic_contact,
            clinic_cntry,
            clinic_state,
            clinic_district,
            clinic_address,
            clinic_pin,
            clinic_coord,
            clinic_email,
            clinic_website,
            clinic_crtdby,
            clinic_introby,
            clionic_servdby
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
        await dbconnect.query(query, [
            clinic_name,
            clinic_code,
            contact,
            country,
            state,
            district,
            address,
            pincode,
            coordinates,
            email,
            website,
            userid,
            introby,
            clinic_servedby || null  // Set to null if not provided
        ]);

        return res.json({ status: "Success" });
    } catch (err) {
        return res.status(400).json({
            status: "fail",
            error: err.message,
        });
    }
});

// NEW: Update clinic route
router.post("/updateclinic", verifytoken.verifyToken, async (req, res) => {
    const {
        clinic_id,
        clinic_name,
        clinic_code,
        clinic_contact,
        clinic_country,
        clinic_state,
        clinic_district,
        clinic_address,
        clinic_pin,
        clinic_email,
        clinic_website,
        clinic_coord,
        clinic_servedby,
        clinic_updby
    } = req.body;

    if (!clinic_id) {
        return res.status(400).json({
            status: "fail",
            message: "Clinic ID is required",
        });
    }

    const query = `
        UPDATE clinics_tbl
        SET
            clinic_name = ?,
            clinic_code = ?,
            clinic_contact = ?,
            clinic_cntry = ?,
            clinic_state = ?,
            clinic_district = ?,
            clinic_address = ?,
            clinic_pin = ?,
            clinic_email = ?,
            clinic_website = ?,
            clinic_coord = ?,
            clionic_servdby = ?,
            clinic_updby = ?
        WHERE clinic_id = ?
    `;

    try {
        const result = await dbconnect.query(query, [
            clinic_name,
            clinic_code,
            clinic_contact,
            clinic_country,
            clinic_state,
            clinic_district,
            clinic_address,
            clinic_pin,
            clinic_email || null,
            clinic_website || null,
            clinic_coord,
            clinic_servedby || null,
            clinic_updby,
            clinic_id
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "fail",
                message: "Clinic not found",
            });
        }

        return res.json({
            status: "Success",
            message: "Clinic updated successfully"
        });
    } catch (err) {
        console.error("Update clinic error:", err);
        return res.status(500).json({
            status: "fail",
            error: err.message,
        });
    }
});

router.post(
    "/deleteclinic/:clinic_id",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { clinic_id } = req.params;

            if (!clinic_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Clinic ID is required",
                });
            }

            const query = "DELETE FROM clinics_tbl WHERE clinic_id = ?";

            const result = await dbconnect.query(query, [clinic_id]);

            if (result.affectedRows === 0) {
                return res.json({
                    status: "Not Found",
                    message: "Clinic not found",
                });
            }

            return res.json({
                status: "success",
                message: "Clinic deleted successfully",
            });
        } catch (error) {
            console.error("Delete clinic error:", error);
            return res.status(500).json({
                status: "Database Error",
                error: error.message,
            });
        }
    }
);

router.get(
    "/editclinic/:clinic_id",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { clinic_id } = req.params;

            if (!clinic_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Clinic ID is required",
                });
            }

            const query = `
                SELECT 
                    clinic_id,
                    clinic_name,
                    clinic_code,
                    clinic_contact,
                    clinic_cntry,
                    clinic_state,
                    clinic_district,
                    clinic_address,
                    clinic_pin,
                    clinic_email,
                    clinic_website,
                    clinic_coord,
                    clionic_servdby
                FROM clinics_tbl
                WHERE clinic_id = ?
            `;

            const result = await dbconnect.query(query, [clinic_id]);

            if (!result || result.length === 0) {
                return res.status(404).json({
                    status: "Failed",
                    message: "Clinic not found",
                    clinic: []
                });
            }

            return res.json({
                status: "Success",
                clinic: result[0],
            });
        } catch (err) {
            console.error("Fetch clinic error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

module.exports = router;