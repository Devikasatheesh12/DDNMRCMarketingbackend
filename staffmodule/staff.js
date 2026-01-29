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


// router.post("/addstaff", verifytoken.verifyToken, async (req, res) => {
//     const {
//         staff_name,
//         staff_spouse,
//         staff_father,
//         staff_code,
//         staff_street,
//         staff_dob,
//         staff_gender,
//         staff_place,
//         staff_district,
//         staff_state,
//         staff_cntry,
//         staff_pin,
//         staff_email,
//         staff_brief,
//         staff_mobile,
//         staff_phone,
//         staff_area,  // This will be a comma-separated string or null
//         staff_region,  // NEW: Region ID
//         userid
//     } = req.body;

//     // Validate required fields
//     if (
//         !staff_name ||
//         !staff_code ||
//         !staff_dob ||
//         !staff_mobile ||
//         !staff_email ||
//         !userid
//     ) {
//         return res.status(400).json({
//             status: "fail",
//             message: "Missing required fields",
//         });
//     }

//     const query = `
//         INSERT INTO staff_table
//         (
//             staff_name,
//             staff_spouse,
//             staff_father,
//             staff_code,
//             staff_street,
//             staff_dob,
//             staff_gender,
//             staff_place,
//             staff_district,
//             staff_state,
//             staff_cntry,
//             staff_pin,
//             staff_email,
//             staff_brief,
//             staff_mobile,
//             staff_phone,
//             staff_area,
//             staff_region,
//             staff_crtby
//         )
//         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
//     `;

//     try {
//         await dbconnect.query(query, [
//             staff_name,
//             staff_spouse,
//             staff_father,
//             staff_code,
//             staff_street,
//             staff_dob,
//             staff_gender,
//             staff_place,
//             staff_district,
//             staff_state,
//             staff_cntry,
//             staff_pin,
//             staff_email,
//             staff_brief,
//             staff_mobile,
//             staff_phone,
//             staff_area,  // Store as comma-separated string
//             staff_region,  // Store region ID
//             userid
//         ]);

//         return res.json({
//             status: "Success",
//             message: "Staff added successfully"
//         });
//     } catch (err) {
//         console.error("Add staff error:", err);
//         return res.status(500).json({
//             status: "fail",
//             error: err.message,
//         });
//     }
// });

router.post("/addstaff", verifytoken.verifyToken, async (req, res) => {
    try {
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
            staff_area,
            staff_region,
            staff_pass,
            userid
        } = req.body;


        if (
            !staff_name ||
            !staff_code ||
            !staff_dob ||
            !staff_mobile ||
            !staff_email ||
            !staff_pass ||
            !userid
        ) {
            return res.status(400).json({
                status: "fail",
                message: "Missing required fields",
            });
        }


        const userResult = await dbconnect.query(
            `
            INSERT INTO user_table
            (
                user_name,
                user_staffname,
                user_pass,
                user_role,
                user_crtdby
            )
            VALUES (?, ?, ?, ?,?)
            `,
            [
                staff_name,
                staff_name,
                staff_pass,
                5,
                userid
            ]
        );

        const newUserId = userResult.insertId;

        /* 🧑‍💼 Insert into staff_table */
        await dbconnect.query(
            `
            INSERT INTO staff_table
            (
                staff_name,
                staff_pass,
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
                staff_region,
                staff_userid,
                staff_crtby
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)
            `,
            [
                staff_name,
                staff_pass,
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
                staff_region,
                newUserId,
                userid
            ]
        );

        return res.json({
            status: "Success",
            message: "Staff and user created successfully",
        });

    } catch (err) {
        console.error("Add staff error:", err);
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

            // 1️⃣ Get linked user_id
            const staffRows = await dbconnect.query(
                "SELECT staff_userid FROM staff_table WHERE staff_id = ?",
                [staff_id]
            );

            if (!staffRows || staffRows.length === 0) {
                return res.json({
                    status: "Not Found",
                    message: "Staff not found",
                });
            }

            const userId = staffRows[0].staff_userid;

            // 2️⃣ Delete user
            if (userId) {
                await dbconnect.query(
                    "DELETE FROM user_table WHERE user_id = ?",
                    [userId]
                );
            }

            // 3️⃣ Delete staff
            const deleteResult = await dbconnect.query(
                "DELETE FROM staff_table WHERE staff_id = ?",
                [staff_id]
            );

            if (deleteResult.affectedRows === 0) {
                return res.json({
                    status: "Not Found",
                    message: "Staff not found",
                });
            }

            return res.json({
                status: "success",
                message: "Staff and user deleted successfully",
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

// Update staff details
router.post("/updatestaffdetails", verifytoken.verifyToken, async (req, res) => {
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
            staff_area,
            staff_region,
            staff_password,
            staff_updby,
        } = req.body;

        console.log("Update request for staff_id:", staff_id);

        if (!staff_password || staff_password.length < 6) {
            return res.json({
                status: "Failed",
                message: "Password is required and must be at least 6 characters long",
            });
        }

        // 1️⃣ Update staff_table
        const staffResult = await dbconnect.query(
            `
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
                staff_region = ?,
                staff_pass = ?,
                staff_updby = ?
            WHERE staff_id = ?
            `,
            [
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
                staff_area,
                staff_region,
                staff_password,
                staff_updby,
                staff_id,
            ]
        );

        if (!staffResult || staffResult.affectedRows === 0) {
            return res.json({
                status: "Failed",
                message: "Staff not updated",
            });
        }

        // 2️⃣ Update user_table (name + password)
        await dbconnect.query(
            `
            UPDATE user_table
            SET 
                user_name = ?,
                user_staffname = ?,
                user_pass = ?
            WHERE user_id = (
                SELECT staff_userid 
                FROM staff_table 
                WHERE staff_id = ?
            )
            `,
            [
                staff_name, 
                staff_name,     
                staff_password, 
                staff_id,
            ]
        );

        return res.json({
            status: "Success",
            message: "Staff and user details updated successfully",
        });

    } catch (err) {
        console.error("Update staff error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});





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


// Get all regions with their areas
router.get("/getregionswithareas", verifytoken.verifyToken, async (req, res) => {
    try {
        // First, get all regions
        const regionsQuery = `
            SELECT region_id, region_name 
            FROM region_tbl 
            ORDER BY region_name
        `;

        const regions = await dbconnect.query(regionsQuery);

        if (!regions || regions.length === 0) {
            return res.json({
                status: "Success",
                regions: [],
            });
        }

        // For each region, get its areas
        const regionsWithAreas = await Promise.all(
            regions.map(async (region) => {
                const areasQuery = `
                    SELECT area_id, area_name 
                    FROM area_tbl 
                    WHERE aregion_id = ? 
                    ORDER BY area_name
                `;

                const areas = await dbconnect.query(areasQuery, [region.region_id]);

                return {
                    region_id: region.region_id,
                    region_name: region.region_name,
                    areas: areas || []
                };
            })
        );

        return res.json({
            status: "Success",
            regions: regionsWithAreas,
        });
    } catch (err) {
        console.error("Get regions with areas error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});



// Get regional manager for a specific region
router.get("/getregionalmanager/:region_id", verifytoken.verifyToken, async (req, res) => {
    try {
        const { region_id } = req.params;

        const query = `
            SELECT u.user_id, u.user_name
            FROM region_tbl r
            INNER JOIN user_table u ON r.region_manager = u.user_id
            WHERE r.region_id = ? 
            AND u.user_status = 1
            LIMIT 1
        `;

        const result = await dbconnect.query(query, [region_id]);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                manager: null,
            });
        }

        return res.json({
            status: "Success",
            manager: result[0],
        });
    } catch (err) {
        console.error("Get regional manager error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

// Get area manager for a specific area
router.get("/getareamanager/:area_id", verifytoken.verifyToken, async (req, res) => {
    try {
        const { area_id } = req.params;

        const query = `
            SELECT u.user_id, u.user_name
            FROM area_tbl a
            INNER JOIN user_table u ON a.area_manager = u.user_id
            WHERE a.area_id = ? 
            AND u.user_status = 1
            LIMIT 1
        `;

        const result = await dbconnect.query(query, [area_id]);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                manager: null,
            });
        }

        return res.json({
            status: "Success",
            manager: result[0],
        });
    } catch (err) {
        console.error("Get area manager error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


// Add these new routes to your existing staff.js file

// Get Area Managers by Regional Manager ID
router.get("/getareamanagersbyregionalmanager/:regional_manager_id", verifytoken.verifyToken, async (req, res) => {
    try {
        const { regional_manager_id } = req.params;

        const query = `
            SELECT DISTINCT u.user_id, u.user_name
            FROM user_table u
            INNER JOIN roles_table r ON r.role_id = u.user_role
            INNER JOIN area_tbl a ON a.area_manager = u.user_id
            INNER JOIN region_tbl reg ON reg.region_id = a.aregion_id
            WHERE reg.region_manager = ?
            AND LOWER(r.role_name) = 'area manager'
            AND u.user_status = 1
            ORDER BY u.user_name
        `;

        const result = await dbconnect.query(query, [regional_manager_id]);

        return res.json({
            status: "Success",
            managers: result || [],
        });
    } catch (err) {
        console.error("Get area managers by regional manager error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

// Get Areas by Area Manager ID
router.get("/getareasbyareamanager/:area_manager_id", verifytoken.verifyToken, async (req, res) => {
    try {
        const { area_manager_id } = req.params;

        const query = `
            SELECT 
                a.area_id,
                a.area_name,
                a.aregion_id,
                r.region_name
            FROM area_tbl a
            LEFT JOIN region_tbl r ON r.region_id = a.aregion_id
            WHERE a.area_manager = ?
            ORDER BY a.area_name
        `;

        const result = await dbconnect.query(query, [area_manager_id]);

        return res.json({
            status: "Success",
            areas: result || [],
        });
    } catch (err) {
        console.error("Get areas by area manager error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});
router.get("/getstaffs", verifytoken.verifyToken, async (req, res) => {
    try {
        const query = `
            SELECT 
                staff_id,
                staff_name,
                staff_email,
                staff_phone,
                staff_region,
                staff_area,
                staff_status
            FROM staff_table
            WHERE staff_status = 1
            ORDER BY staff_name ASC
        `;

        const staffs = await dbconnect.query(query);

        return res.json({
            status: "Success",
            staffs: staffs,
        });
    } catch (err) {
        console.error("Get staffs error:", err);
        return res.status(500).json({
            status: "Error",
            message: "Database error",
        });
    }
});

/**
 * GET /staff/getstaffsbyregion/:region_id
 * Fetch all staff members assigned to a specific region
 */
router.get("/getstaffsbyregion/:region_id", verifytoken.verifyToken, async (req, res) => {
    try {
        const { region_id } = req.params;

        const query = `
            SELECT 
                s.staff_id,
                s.staff_name,
                s.staff_email,
                s.staff_phone,
                s.staff_region,
                s.staff_area,
                s.staff_status
            FROM staff_table s
            WHERE FIND_IN_SET(?, s.staff_region) > 0
            ORDER BY s.staff_name ASC
        `;

        const staffs = await dbconnect.query(query, [region_id]);

        return res.json({
            status: "Success",
            staffs: staffs,
        });
    } catch (err) {
        console.error("Get staffs by region error:", err);
        return res.status(500).json({
            status: "Error",
            message: "Database error",
        });
    }
});

/**
 * GET /staff/getstaffsbyarea/:area_id
 * Fetch all staff members assigned to a specific area
 */
router.get("/getstaffsbyarea/:area_id", verifytoken.verifyToken, async (req, res) => {
    try {
        const { area_id } = req.params;

        const query = `
            SELECT 
                s.staff_id,
                s.staff_name,
                s.staff_email,
                s.staff_phone,
                s.staff_region,
                s.staff_area,
                s.staff_status
            FROM staff_table s
            WHERE FIND_IN_SET(?, s.staff_area) > 0
            ORDER BY s.staff_name ASC
        `;

        const staffs = await dbconnect.query(query, [area_id]);

        return res.json({
            status: "Success",
            staffs: staffs,
        });
    } catch (err) {
        console.error("Get staffs by area error:", err);
        return res.status(500).json({
            status: "Error",
            message: "Database error",
        });
    }
});

/**
 * GET /staff/getstaff
 * Get staff details for the authenticated user
 */
router.get("/getstaff", verifytoken.verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const query = `
            SELECT
                staff_id,
                staff_name,
                staff_code,
                staff_mobile,
                staff_email,
                staff_status,
                staff_userid
            FROM staff_table
            WHERE staff_userid = ?
        `;

        const result = await dbconnect.query(query, [userId]);

        if (!result || result.length === 0) {
            return res.status(404).json({
                status: "Not Found",
                message: "No staff record found for this user",
            });
        }

        return res.json({
            status: "Success",
            staff: result[0],
        });
    } catch (err) {
        console.error("Get staff error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

module.exports = router;