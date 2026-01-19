const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router();

/**
 * GET: Fetch all active doctors
 */
router.get(
  "/findalldoctors",
  verifytoken.verifyToken,
  async (req, res) => {
    const query = `
    SELECT
  d.doctor_id,
  d.doctor_name,
  d.doctor_qualification,
  d.doctor_mobile,
  d.doctor_email,
  d.doctor_gender,
  d.doctor_status,
  d.doctor_address,

  d.doctor_country AS doctor_country_id,
  c.cntry_name     AS doctor_countryname,

  d.doctor_state   AS doctor_state_id,
  s.state_name     AS doctor_statename,

  d.doctor_district AS doctor_district_id,
  dist.district_name AS doctor_districtname,

  d.doctor_pin,
  d.doctor_coordinates,
  
  d.doctor_servedby,
  st.staff_name

FROM doctors_table d
LEFT JOIN countries_tbl c
  ON d.doctor_country = c.cntry_id
LEFT JOIN states_tbl s
  ON d.doctor_state = s.state_id
LEFT JOIN districts_tbl dist
  ON d.doctor_district = dist.district_id
LEFT JOIN staff_table st
  ON d.doctor_servedby = st.staff_id

WHERE d.doctor_status = 1;


    `;

    try {
      const result = await dbconnect.query(query);

      if (!result || result.length === 0) {
        return res.json({
          status: "Not Found",
          doctors: [],
        });
      }

      return res.json({
        status: "Success",
        doctors: result,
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
 * POST: Add doctor
 */
router.post("/adddoctor", verifytoken.verifyToken, async (req, res) => {
  const {
    doctor_name,
    doctor_qualification,
    doctor_mobile,
    doctor_email,
    doctor_gender,
    doctor_address,
    doctor_countryname,   // country_id
    doctor_statename,     // state_id
    doctor_districtname,  // district_id
    doctor_pin,
    doctor_coordinates,
    doctor_servedby,      // staff_id
    doctor_introby,       // user_id who introduced
    doctor_status,
    doctor_crtby          // only for adding
  } = req.body;

  if (!doctor_name || !doctor_mobile || !doctor_countryname || !doctor_statename || !doctor_districtname) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    INSERT INTO doctors_table (
      doctor_name,
      doctor_qualification,
      doctor_mobile,
      doctor_email,
      doctor_gender,
      doctor_address,
      doctor_country,
      doctor_state,
      doctor_district,
      doctor_pin,
      doctor_coordinates,
      doctor_servedby,
      doctor_introby,
      doctor_status,
      doctor_crtby
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  try {
    await dbconnect.query(query, [
      doctor_name,
      doctor_qualification,
      doctor_mobile,
      doctor_email,
      doctor_gender,
      doctor_address,
      doctor_countryname,
      doctor_statename,
      doctor_districtname,
      doctor_pin,
      doctor_coordinates,
      doctor_servedby || null,
      doctor_introby || null,
      doctor_status ?? 1,
      doctor_crtby,
    ]);

    return res.json({
      status: "success",
      message: "Doctor added successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: "Database Error",
      error: err.message,
    });
  }
});

/**
 * GET: Edit doctor - Fetch doctor by ID
 */
router.get(
  "/editdoctor/:doctor_id",
  verifytoken.verifyToken,
  async (req, res) => {
    const query = `
     SELECT
  doctor_id,
  doctor_name,
  doctor_qualification,
  doctor_mobile,
  doctor_email,
  doctor_gender,
  doctor_address,
  doctor_district AS doctor_district_id,
  doctor_state AS doctor_state_id,
  doctor_country AS doctor_country_id,
  doctor_pin,
  doctor_coordinates,
  doctor_servedby,
  doctor_status
FROM doctors_table
WHERE doctor_id = ?

    `;

    try {
      const [result] = await dbconnect.query(query, [req.params.doctor_id]);

      return res.json({
        status: "Success",
        response: result || [],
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
 * POST: Update doctor
 */
router.post("/updatedoctor", verifytoken.verifyToken, async (req, res) => {
  const {
    doctor_name,
    doctor_qualification,
    doctor_mobile,
    doctor_email,
    doctor_gender,
    doctor_status,
    doctor_updby,         // only for updating
    doctor_id,
    doctor_address,
    doctor_districtname,
    doctor_statename,
    doctor_countryname,
    doctor_pin,
    doctor_coordinates,
    doctor_servedby,      // staff_id
  } = req.body;

  // Validate required fields
  if (!doctor_id || !doctor_name || !doctor_mobile || !doctor_email) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    UPDATE doctors_table
    SET 
      doctor_name = ?, 
      doctor_qualification = ?, 
      doctor_mobile = ?, 
      doctor_email = ?, 
      doctor_gender = ?, 
      doctor_status = ?, 
      doctor_updby = ?,
      doctor_address = ?,
      doctor_district = ?,
      doctor_state = ?,
      doctor_country = ?,
      doctor_pin = ?,
      doctor_coordinates = ?,
      doctor_servedby = ?
    WHERE doctor_id = ?
  `;

  try {
    await dbconnect.query(query, [
      doctor_name,
      doctor_qualification,
      doctor_mobile,
      doctor_email,
      doctor_gender,
      doctor_status,
      doctor_updby,
      doctor_address,
      doctor_districtname,
      doctor_statename,
      doctor_countryname,
      doctor_pin,
      doctor_coordinates,
      doctor_servedby || null,
      doctor_id,
    ]);

    return res.json({ status: "success" });
  } catch (err) {
    console.error("Update error:", err);
    return res.status(400).json({
      status: "fail",
      error: err.message,
    });
  }
});

/**
 * POST: Delete doctor
 */
router.post("/deletedoctor/:doctor_id", verifytoken.verifyToken, async (req, res) => {
  const { doctor_id } = req.params;

  if (!doctor_id) {
    return res.status(400).json({
      status: "fail",
      message: "Missing doctor_id",
    });
  }

  const query = "DELETE FROM doctors_table WHERE doctor_id = ?";

  try {
    const result = await dbconnect.query(query, [doctor_id]);

    // Check if a row was actually deleted
    const affectedRows = Array.isArray(result) ? result[0].affectedRows : result.affectedRows;

    if (!affectedRows || affectedRows === 0) {
      return res.status(404).json({
        status: "fail",
        message: "Doctor not found or already deleted",
      });
    }

    return res.json({
      status: "success",
      message: "Doctor deleted successfully",
    });
  } catch (err) {
    console.error("Delete doctor error:", err);
    return res.status(500).json({
      status: "fail",
      error: err.message,
    });
  }
});

module.exports = router;