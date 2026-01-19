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
            hospitals: result || [],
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

            co.cntry_name,
            s.state_name,
            d.district_name
        FROM clinics_tbl c
        LEFT JOIN countries_tbl co
            ON c.clinic_cntry = co.cntry_id
        LEFT JOIN states_tbl s 
            ON c.clinic_state = s.state_id
        LEFT JOIN districts_tbl d 
            ON c.clinic_district = d.district_id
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
        email,       // <-- new
        website,     // <-- new
        userid,
        introby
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
            clinic_introby
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)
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
            introby
        ]);

        return res.json({ status: "Success" });
    } catch (err) {
        return res.status(400).json({
            status: "fail",
            error: err.message,
        });
    }
});
module.exports = router;