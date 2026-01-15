const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router()

router.get("/findallstaff", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT  
      s.staff_id,
      s.staff_code,
      s.staff_name,
      s.staff_district,
      d.district_name, 
      s.staff_mobile,
      s.staff_status
    FROM staff_table s
    LEFT JOIN districts_tbl d 
      ON s.staff_district = d.district_id
    WHERE s.staff_status = 1
    ORDER BY s.staff_name
  `;

    try {
        const result = await dbconnect.query(query);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                staff: [],
            });
        }

        return res.json({
            status: "Success",
            staff: result,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


router.post("/addstaff", verifytoken.verifyToken, async (req, res) => {
    const {
        staff_name,
        staff_spouse,
        staff_father,
        staff_code,
        staff_street,
        staff_dob,
        staff_gender,
        staff_place,
        staff_district,
        staff_state,
        staff_cntry,
        staff_pin,
        staff_email,
        staff_brief,
        staff_mobile,
        staff_phone,
        staff_area,  // This will be a comma-separated string or null
        userid
    } = req.body;

    // Validate required fields
    if (
        !staff_name ||
        !staff_code ||
        !staff_dob ||
        !staff_mobile ||
        !staff_email ||
        !userid
    ) {
        return res.status(400).json({
            status: "fail",
            message: "Missing required fields",
        });
    }

    const query = `
        INSERT INTO staff_table
        (
            staff_name,
            staff_spouse,
            staff_father,
            staff_code,
            staff_street,
            staff_dob,
            staff_gender,
            staff_place,
            staff_district,
            staff_state,
            staff_cntry,
            staff_pin,
            staff_email,
            staff_brief,
            staff_mobile,
            staff_phone,
            staff_area,
            staff_crtby
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
        await dbconnect.query(query, [
            staff_name,
            staff_spouse,
            staff_father,
            staff_code,
            staff_street,
            staff_dob,
            staff_gender,
            staff_place,
            staff_district,
            staff_state,
            staff_cntry,
            staff_pin,
            staff_email,
            staff_brief,
            staff_mobile,
            staff_phone,
            staff_area,  // Store as comma-separated string
            userid
        ]);

        return res.json({
            status: "Success",
            message: "Staff added successfully"
        });
    } catch (err) {
        console.error("Add staff error:", err);
        return res.status(500).json({
            status: "fail",
            error: err.message,
        });
    }
});


router.get("/getallcountry", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT cntry_id, cntry_name
    FROM countries_tbl
  `;

    try {
        const result = await dbconnect.query(query);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                countries: [],
            });
        }

        return res.json({
            status: "Success",
            countries: result,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

router.get("/getstates/:state_country", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT state_id, state_name
    FROM states_tbl
    WHERE state_country = ?
    ORDER BY state_name
  `;

    try {
        const { state_country } = req.params;

        const result = await dbconnect.query(query, [state_country]);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                states: [],
            });
        }

        return res.json({
            status: "Success",
            states: result,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


router.get("/getdistricts/:district_state", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT district_id, district_name
    FROM districts_tbl
    WHERE district_state = ?
  
  `;

    try {
        const { district_state } = req.params;

        const result = await dbconnect.query(query, [district_state]);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                districts: [],
            });
        }

        return res.json({
            status: "Success",
            districts: result,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

router.post(
    "/deletestaff/:staff_id",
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

            const query = "DELETE FROM staff_table WHERE staff_id = ?";

            const result = await dbconnect.query(query, [staff_id]);

            if (result.affectedRows === 0) {
                return res.json({
                    status: "Not Found",
                    message: "Staff not found",
                });
            }

            return res.json({
                status: "success",
                message: "Staff deleted successfully",
            });

        } catch (error) {
            console.error("Delete staff error:", error);
            return res.status(500).json({
                status: "Database Error",
                error: error.message,
            });
        }
    }
);


//editstaff
router.get("/editstaff/:staff_id", verifytoken.verifyToken, async (req, res) => {
    try {
        const { staff_id } = req.params;
        console.log("Requested staff_id:", staff_id);

        const rows = await dbconnect.query(`
            SELECT 
                s.*,
                c.cntry_name,
                st.state_name,
                d.district_name
            FROM staff_table s
            LEFT JOIN countries_tbl c ON s.staff_cntry = c.cntry_id
            LEFT JOIN states_tbl st ON s.staff_state = st.state_id
            LEFT JOIN districts_tbl d ON s.staff_district = d.district_id
            WHERE s.staff_id = ?
        `, [staff_id]);
        
        console.log("DB rows:", rows);

        if (!rows || rows.length === 0) {
            return res.json({
                status: "Not Found",
                staff: null,
            });
        }

        return res.json({
            status: "Success",
            staff: rows[0],
        });

    } catch (err) {
        console.error("Edit staff error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


// Update staff details (now includes staff_area)
router.post(
    "/updatestaffdetails",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const {
                staff_id,
                staff_name,
                staff_spouse,
                staff_father,
                staff_code,
                staff_dob,
                staff_gender,
                staff_mobile,
                staff_phone,
                staff_email,
                staff_brief,
                staff_street,
                staff_place,
                staff_cntry,
                staff_state,
                staff_district,
                staff_pin,
                staff_status,
                staff_area,  // Added staff_area
                staff_updby,
            } = req.body;

            const query = `
                UPDATE staff_table 
                SET 
                    staff_name = ?,
                    staff_spouse = ?,
                    staff_father = ?,
                    staff_code = ?,
                    staff_dob = ?,
                    staff_gender = ?,
                    staff_mobile = ?,
                    staff_phone = ?,
                    staff_email = ?,
                    staff_brief = ?,
                    staff_street = ?,
                    staff_place = ?,
                    staff_cntry = ?,
                    staff_state = ?,
                    staff_district = ?,
                    staff_pin = ?,
                    staff_status = ?,
                    staff_area = ?,
                    staff_updby = ?
                WHERE staff_id = ?
            `;

            const result = await dbconnect.query(query, [
                staff_name,
                staff_spouse,
                staff_father,
                staff_code,
                staff_dob,
                staff_gender,
                staff_mobile,
                staff_phone,
                staff_email,
                staff_brief,
                staff_street,
                staff_place,
                staff_cntry,
                staff_state,
                staff_district,
                staff_pin,
                staff_status,
                staff_area,  // Include staff_area in update
                staff_updby,
                staff_id,
            ]);

            if (!result || result.affectedRows === 0) {
                return res.json({
                    status: "Failed",
                    message: "No record updated",
                });
            }

            return res.json({
                status: "updated",
                message: "Successfully Updated",
            });
        } catch (err) {
            console.error("Update staff error:", err);
            return res.status(500).json({
                status: "Database Error",
                error: err.message,
            });
        }
    }
);

// Get all areas for dropdown
router.get("/getallareas", verifytoken.verifyToken, async (req, res) => {
    try {
        const query = `
            SELECT area_id, area_name 
            FROM area_tbl 
            ORDER BY area_name
        `;

        const areas = await dbconnect.query(query);

        return res.json({
            status: "Success",
            areas: areas || [],
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


router.post("/updatestaffareas", verifytoken.verifyToken, async (req, res) => {
    try {
        const { staff_id, area_ids } = req.body;

        if (!staff_id) {
            return res.status(400).json({
                status: "Failed",
                message: "Staff ID is required",
            });
        }

     
        const areaString = area_ids && area_ids.length > 0
            ? area_ids.join(',')
            : null;

        const query = `
            UPDATE staff_table 
            SET staff_area = ? 
            WHERE staff_id = ?
        `;

        await dbconnect.query(query, [areaString, staff_id]);

        return res.json({
            status: "Success",
            message: "Areas updated successfully",
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

module.exports = router;