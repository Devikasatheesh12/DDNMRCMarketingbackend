const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");
const router = express.Router()


router.get("/getprogramtree", verifytoken.verifyToken, async (req, res) => {
    const query = `
    WITH RECURSIVE treeview (
      pgm_id, pgm_menu, pgm_url, pgm_icon, pgm_parent, pgm_parentname,
      pgm_serial, seq, pgm_status
    ) AS (
      SELECT 
        p.pgm_id, p.pgm_menu, p.pgm_url, p.pgm_icon, p.pgm_parent, CAST('#' AS CHAR) AS pgm_parentname, 
        p.pgm_serial, CAST(p.pgm_id AS CHAR) AS seq, p.pgm_status
      FROM programs_tbl p 
      WHERE p.pgm_status = 1 AND p.pgm_parent = 0
      UNION ALL
      SELECT 
        y.pgm_id, y.pgm_menu, y.pgm_url, y.pgm_icon, y.pgm_parent,
        (SELECT x.pgm_menu FROM programs_tbl x WHERE x.pgm_id = y.pgm_parent) AS pgm_parentname,
        y.pgm_serial,
        CONCAT(tv.seq, '_', CAST(y.pgm_id AS CHAR)) AS seq,
        y.pgm_status
      FROM programs_tbl y
      JOIN treeview tv ON y.pgm_parent = tv.pgm_id
      WHERE y.pgm_status = 1
    )
    SELECT * FROM treeview
    ORDER BY seq, pgm_serial;
  `;

    try {
        const result = await dbconnect.query(query);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                programs: [],
            });
        }

        return res.json({
            status: "Success",
            programs: result,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


router.post("/addprogram", verifytoken.verifyToken, async (req, res) => {
    const { userpgm_pgm, userpgm_programs, userpgm_program_names, userpgm_crtdby } = req.body;

    const checkQuery = "SELECT * FROM userpgm_tbl WHERE userpgm_pgm = ?";
    const insertQuery = `
    INSERT INTO userpgm_tbl 
      (userpgm_pgm, userpgm_programs, userpgm_pgmnames, userpgm_crtdby) 
    VALUES (?, ?, ?, ?)
  `;

    try {
        // Check if the role already has programs assigned
        const checkResult = await dbconnect.query(checkQuery, [userpgm_pgm]);

        if (checkResult.length > 0) {
            return res.json({
                status: "exists",
                message: "Programs already assigned to this role.",
            });
        }

        // Insert new programs
        const insertResult = await dbconnect.query(insertQuery, [
            userpgm_pgm,
            userpgm_programs,
            userpgm_program_names,
            userpgm_crtdby,
        ]);

        return res.json({ status: "success" });

    } catch (err) {
        console.error("Database Error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


//list program
router.get("/findallprogram", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT 
      a.*, 
      b.role_name 
    FROM userpgm_tbl a
    LEFT JOIN roles_table b 
      ON b.role_id = a.userpgm_pgm
    ORDER BY a.userpgm_id
  `;

    try {
        const result = await dbconnect.query(query);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                programs: [],
            });
        }

        return res.json({
            status: "Success",
            programs: result,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


router.get("/editpgm/:userpgm_id", verifytoken.verifyToken, async (req, res) => {
    const query = "SELECT * FROM userpgm_tbl WHERE userpgm_id = ?";

    try {
        const result = await dbconnect.query(query, [req.params.userpgm_id]);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                program: null,
            });
        }

        return res.json({
            status: "Success",
            program: result[0], // return single program object
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


router.post("/updateprogram", verifytoken.verifyToken, async (req, res) => {
    const query = `
    UPDATE userpgm_tbl 
    SET userpgm_pgm = ?, 
        userpgm_programs = ?, 
        userpgm_pgmnames = ?, 
        userpgm_updby = ? 
    WHERE userpgm_id = ?
  `;

    const { userpgm_pgm, userpgm_programs, userpgm_program_names, userpgm_updby, userpgm_id } = req.body;

    try {
        const result = await dbconnect.query(query, [
            userpgm_pgm,
            userpgm_programs,
            userpgm_program_names,
            userpgm_updby,
            userpgm_id,
        ]);

        if (!result || result.affectedRows === 0) {
            return res.json({
                status: "Not Found",
                message: "Program record not found or no changes made.",
            });
        }

        return res.json({
            status: "success",
            message: "Program updated successfully",
        });

    } catch (err) {
        console.error("Database Error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

router.post("/deleteprogram/:userpgm_id", verifytoken.verifyToken, async (req, res) => {
    const query = "DELETE FROM userpgm_tbl WHERE userpgm_id = ?";
    const { userpgm_id } = req.params;

    try {
        const result = await dbconnect.query(query, [userpgm_id]);

        if (!result || result.affectedRows === 0) {
            return res.json({
                status: "Not Found",
                message: "Program record not found or already deleted.",
            });
        }

        return res.json({
            status: "deleted",
            message: "Program deleted successfully",
        });

    } catch (err) {
        console.error("Database Error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


module.exports = router;
