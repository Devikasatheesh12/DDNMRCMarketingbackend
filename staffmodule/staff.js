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
    const query = `
    INSERT INTO staff_table (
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
      staff_crtby
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `;

    const values = [
        req.body.staff_name,
        req.body.staff_spouse,
        req.body.staff_father,
        req.body.staff_code,
        req.body.staff_street,
        req.body.staff_dob,
        req.body.staff_gender,
        req.body.staff_place,
        req.body.staff_district,
        req.body.staff_state,
        req.body.staff_cntry,
        req.body.staff_pin,
        req.body.staff_email,
        req.body.staff_brief,
        req.body.staff_mobile,
        req.body.staff_phone,
        req.body.userid,
    ];

    try {
        const result = await dbconnect.query(query, values);

        if (!result || result.affectedRows === 0) {
            return res.json({
                status: "Failed",
                message: "Staff not added",
            });
        }

        return res.json({
            status: "Success",
            message: "Staff added successfully",
            staff_id: result.insertId,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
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

            const result = await dbconnect.query(query, [staff_id]); // <-- fix here

            // If using mysql2/promise and execute, you can destructure like this:
            // const [result] = await dbconnect.execute(query, [staff_id]);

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

        // Remove array destructuring if using mysql
        const rows = await dbconnect.query(`SELECT 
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


// update staff details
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
                // staff_image,
                // staff_signature,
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

module.exports = router;