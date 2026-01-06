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
        doctor_id,
        doctor_name,
        doctor_qualification,
        doctor_mobile,
        doctor_email,
        doctor_gender,
        doctor_address,
        doctor_districtname,
        doctor_statename,
        doctor_countryname,
        doctor_coordinates,
        doctor_pin,
        doctor_status
      FROM doctors_table
      WHERE doctor_status = 1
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
    doctor_districtname,
    doctor_statename,
    doctor_countryname,
    doctor_coordinates,
    doctor_pin,
    doctor_crtby
  } = req.body;

  if (!doctor_name || !doctor_mobile || !doctor_email) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    INSERT INTO doctors_table
      (doctor_name, doctor_qualification, doctor_mobile, doctor_email, doctor_gender, doctor_address, doctor_districtname, doctor_statename, doctor_countryname, doctor_coordinates, doctor_pin, doctor_crtdby)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  try {
    await dbconnect.query(query, [
      doctor_name,
      doctor_qualification,
      doctor_mobile,
      doctor_email,
      doctor_gender,
      doctor_address,
      doctor_districtname,
      doctor_statename,
      doctor_countryname,
      doctor_coordinates,
      doctor_pin,
      doctor_crtby,
    ]);

    return res.json({ status: "success" });
  } catch (err) {
    return res.status(400).json({
      status: "fail",
      error: err.message,
    });
  }
});

/**
 * GET: Edit doctor - Fetch doctor by ID
 */
router.get("/editdoctor/:doctor_id", verifytoken.verifyToken, async (req, res) => {
  const query = `
    SELECT
      doctor_id,
      doctor_name,
      doctor_qualification,
      doctor_mobile,
      doctor_email,
      doctor_gender,
      doctor_address,
      doctor_districtname,
      doctor_statename,
      doctor_countryname,
      doctor_coordinates,
      doctor_pin,
      doctor_status
    FROM doctors_table
    WHERE doctor_id = ?
  `;

  try {
    const result = await dbconnect.query(query, [req.params.doctor_id]);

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
});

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
    doctor_address,
    doctor_districtname,
    doctor_statename,
    doctor_countryname,
    doctor_coordinates,
    doctor_pin,
    doctor_status,
    doctor_updby,
    doctor_id,
  } = req.body;

  if (!doctor_id || !doctor_name || !doctor_mobile || !doctor_email) {
    return res.status(400).json({
      status: "fail",
      message: "Missing required fields",
    });
  }

  const query = `
    UPDATE doctors_table
    SET doctor_name = ?, doctor_qualification = ?, doctor_mobile = ?, doctor_email = ?, doctor_gender = ?, doctor_address = ?, doctor_districtname = ?, doctor_statename = ?, doctor_countryname = ?, doctor_coordinates = ?, doctor_pin = ?, doctor_status = ?, doctor_updby = ?
    WHERE doctor_id = ?
  `;

  try {
    await dbconnect.query(query, [
      doctor_name,
      doctor_qualification,
      doctor_mobile,
      doctor_email,
      doctor_gender,
      doctor_address,
      doctor_districtname,
      doctor_statename,
      doctor_countryname,
      doctor_coordinates,
      doctor_pin,
      doctor_status,
      doctor_updby,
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