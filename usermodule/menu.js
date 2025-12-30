const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router()



//get program name
router.get("/getprograms", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT 
      pgm_id,
      pgm_menu,
      pgm_icon,
      pgm_parent,
      pgm_url
    FROM programs_tbl
    WHERE pgm_status = 1
    ORDER BY pgm_menu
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

// list menu
router.get("/findallmenu", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT *
    FROM programs_tbl
    WHERE pgm_status = 1
    ORDER BY pgm_id
  `;

    try {
        const result = await dbconnect.query(query);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                menu: [],
            });
        }

        return res.json({
            status: "Success",
            menu: result,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

router.post("/addmenu", verifytoken.verifyToken, async (req, res) => {
    const {
        pgm_menu,
        pgm_url,
        pgm_icon,
        pgm_parent,
        pgm_parentname,
        pgm_crtdby,
    } = req.body;

    const query = `
    INSERT INTO programs_tbl 
      (pgm_menu, pgm_url, pgm_icon, pgm_parent, pgm_parentname, pgm_serial, pgm_crtdby)
    SELECT ?, ?, ?, ?, ?, IFNULL(MAX(pgm_serial), 0) + 1, ?
    FROM programs_tbl
  `;

    try {
        const result = await dbconnect.query(query, [
            pgm_menu,
            pgm_url,
            pgm_icon,
            pgm_parent,
            pgm_parentname,
            pgm_crtdby,
        ]);

        if (!result) {
            return res.json({
                status: "Failed",
                message: "Menu could not be added",
            });
        }

        return res.json({
            status: "Success",
            message: "Menu added successfully",
            menuId: result.insertId,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

// edit menu
router.get("/editmenu/:pgm_id", verifytoken.verifyToken, async (req, res) => {
    const query = `
    SELECT *
    FROM programs_tbl
    WHERE pgm_id = ?
  `;

    try {
        const result = await dbconnect.query(query, [req.params.pgm_id]);

        if (!result || result.length === 0) {
            return res.json({
                status: "Not Found",
                menu: [],
            });
        }

        return res.json({
            status: "Success",
            menu: result,
        });
    } catch (err) {
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});

// Update menu
router.post("/updatemenu", verifytoken.verifyToken, async (req, res) => {
    const {
        pgm_menu,
        pgm_url,
        pgm_icon,
        pgm_serial,
        pgm_parent,
        pgm_parentname,
        pgm_status,
        pgm_updtby,
        pgm_id,
    } = req.body;

    if (!pgm_id || !pgm_menu) {
        return res.status(400).json({
            status: "Failed",
            message: "Missing required fields",
        });
    }

    const query = `
        UPDATE programs_tbl
        SET pgm_menu = ?, 
            pgm_url = ?, 
            pgm_icon = ?, 
            pgm_serial = ?,
            pgm_parent = ?, 
            pgm_parentname = ?, 
            pgm_status = ?, 
            pgm_updby = ?
        WHERE pgm_id = ?
    `;

    try {
        const result = await dbconnect.query(query, [
            pgm_menu,
            pgm_url,
            pgm_icon,
            pgm_serial,
            pgm_parent,
            pgm_parentname,
            pgm_status,
            pgm_updtby,
            pgm_id,
        ]);

        if (!result.affectedRows || result.affectedRows === 0) {
            return res.status(404).json({
                status: "Failed",
                message: "Menu not found or no changes made",
            });
        }

        return res.json({
            status: "Success",
            message: "Menu updated successfully",
        });
    } catch (err) {
        console.error("Update menu error:", err);
        return res.status(500).json({
            status: "Database Error",
            error: err.message,
        });
    }
});


// Delete 
router.post(
    "/deletemenu/:pgm_id",
    verifytoken.verifyToken,
    async (req, res) => {
        const { pgm_id } = req.params;
        const query = "DELETE FROM programs_tbl WHERE pgm_id = ?";

        try {
            const result = await dbconnect.query(query, [pgm_id]);
            if (!result || result.affectedRows === 0) {
                return res.json({
                    status: "Not Found",
                });
            }

            return res.json({
                status: "Success",
                message: "Menu deleted successfully",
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