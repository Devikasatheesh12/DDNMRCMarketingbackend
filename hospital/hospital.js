const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router();

router.get("/findallhospitals", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT hosp_id, hosp_name
    FROM hospital_tbl
    WHERE hosp_status = 1
    ORDER BY hosp_name
  `;

    try {
        const result = await dbconnect.query(query);

        return res.json({
            status: "Success",
            hospitals: result || [],
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

router.get("/findallactivehospitals", verifytoken.verifyToken, async (req, res) => {
    const query = `
        SELECT
            h.hosp_id,
            h.hosp_name,
            h.hosp_code,
            h.hosp_contact,
            h.hosp_address,
            h.hosp_pin,
            h.hosp_coord,
            h.hosp_email,
            h.hosp_website,
            c.cntry_name,
            s.state_name,
            d.district_name,
            st.staff_name,
            st.staff_code
        FROM hospital_tbl h
        LEFT JOIN countries_tbl c 
            ON h.hosp_country = c.cntry_id
        LEFT JOIN states_tbl s 
            ON h.hosp_state = s.state_id
        LEFT JOIN districts_tbl d 
            ON h.hosp_district = d.district_id
        LEFT JOIN staff_table st
            ON h.hosp_servedby = st.staff_id
        WHERE h.hosp_status = 1
        ORDER BY h.hosp_name ASC
    `;
    try {
        const result = await dbconnect.query(query);

        return res.json({
            status: "Success",
            hospitals: result || [],
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

router.post(
    "/deletehospital/:hosp_id",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { hosp_id } = req.params;

            if (!hosp_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Hospital ID is required",
                });
            }

            const query = "DELETE FROM hospital_tbl WHERE hosp_id = ?";

            const result = await dbconnect.query(query, [hosp_id]);

            if (result.affectedRows === 0) {
                return res.json({
                    status: "Not Found",
                    message: "Hospital not found",
                });
            }

            return res.json({
                status: "success",
                message: "Hospital deleted successfully",
            });
        } catch (error) {
            console.error("Delete hospital error:", error);
            return res.status(500).json({
                status: "Database Error",
                error: error.message,
            });
        }
    }
);

router.post("/addhospital", verifytoken.verifyToken, async (req, res) => {
    const {
        hospital_name,
        hospital_code,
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
        introby,  // Added introby
        hospital_servedby  // Added staff assignment
    } = req.body;
    
    if (
        !hospital_name ||
        !hospital_code ||
        !contact ||
        !country ||
        !state ||
        !district ||
        !address ||
        !pincode ||
        !coordinates ||
        !userid
    ) {
        return res.status(400).json({
            status: "fail",
            message: "Missing required fields",
        });
    }

    const query = `
        INSERT INTO hospital_tbl
        (
            hosp_name,
            hosp_code,
            hosp_contact,
            hosp_country,
            hosp_state,
            hosp_district,
            hosp_address,
            hosp_pin,
            hosp_coord,
            hosp_email,      
            hosp_website,
            hosp_servedby,
            hosp_introby,
            hosp_crtby
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
        await dbconnect.query(query, [
            hospital_name,
            hospital_code,
            contact,
            country,
            state,
            district,
            address,
            pincode,
            coordinates,
            email,
            website,
            hospital_servedby || null,  // Handle empty value as null
            introby,  // Added introby
            userid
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
    "/edithospital/:hosp_id",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { hosp_id } = req.params;

            if (!hosp_id) {
                return res.status(400).json({
                    status: "Failed",
                    message: "Hospital ID is required",
                });
            }

            const query = `
                SELECT 
                    hosp_id,
                    hosp_name,
                    hosp_code,
                    hosp_contact,
                    hosp_country,
                    hosp_state,
                    hosp_district,
                    hosp_address,
                    hosp_pin,
                    hosp_email,
                    hosp_website,
                    hosp_coord,
                    hosp_servedby
                FROM hospital_tbl
                WHERE hosp_id = ?
            `;

            const result = await dbconnect.query(query, [hosp_id]);

            if (!result || result.length === 0) {
                return res.status(404).json({
                    status: "Failed",
                    message: "Hospital not found",
                    hospital: []
                });
            }

            return res.json({
                status: "Success",
                hospital: result[0],
            });
        } catch (err) {
            console.error("Fetch hospital error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

router.post(
    "/updatehospital",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const {
                hosp_id,
                hosp_name,
                hosp_code,
                hosp_contact,
                hosp_country,
                hosp_state,
                hosp_district,
                hosp_address,
                hosp_pin,
                hosp_email,
                hosp_website,
                hosp_coord,
                hosp_servedby,
                hosp_updby,
            } = req.body;

            const query = `
                UPDATE hospital_tbl
                SET
                    hosp_name = ?,
                    hosp_code = ?,
                    hosp_contact = ?,
                    hosp_country = ?,
                    hosp_state = ?,
                    hosp_district = ?,
                    hosp_address = ?,
                    hosp_pin = ?,
                    hosp_email = ?,
                    hosp_website = ?,
                    hosp_coord = ?,
                    hosp_servedby = ?,
                    hosp_updby = ?
                WHERE hosp_id = ?
            `;

            const result = await dbconnect.query(query, [
                hosp_name,
                hosp_code,
                hosp_contact,
                hosp_country,
                hosp_state,
                hosp_district,
                hosp_address,
                hosp_pin,
                hosp_email,
                hosp_website,
                hosp_coord,
                hosp_servedby || null,  // Handle empty value as null
                hosp_updby,
                hosp_id,
            ]);

            if (!result || result.affectedRows === 0) {
                return res.json({
                    status: "Failed",
                    message: "No record updated",
                });
            }

            return res.json({
                status: "updated",
                message: "Hospital updated successfully",
            });
        } catch (err) {
            console.error("Update hospital error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

module.exports = router;