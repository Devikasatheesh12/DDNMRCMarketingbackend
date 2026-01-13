// const express = require("express");
// const dbconnect = require("../dbconnection");
// const verifytoken = require("../tokenverify");

// const router = express.Router()


// router.get(
//     "/getstafflocations",
//     verifytoken.verifyToken,
//     async (req, res) => {
//         try {
//             const query = `
//                 SELECT 
//                     staff_id,
//                     staff_name,
//                     staff_coord
//                 FROM staff_table
//                 WHERE staff_coord IS NOT NULL
//                   AND staff_coord != ''
//             `;

//             const rows = await dbconnect.query(query);

//             const locations = rows
//                 .map((row) => {
//                     if (!row.staff_coord.includes(",")) return null;

//                     const [lat, lng] = row.staff_coord.split(",");

//                     return {
//                         staff_id: row.staff_id,
//                         staff_name: row.staff_name,
//                         latitude: Number(lat.trim()),
//                         longitude: Number(lng.trim()),
//                     };
//                 })
//                 .filter(Boolean);

//             return res.json({
//                 status: "Success",
//                 data: locations,
//             });
//         } catch (err) {
//             console.error("Staff location fetch error:", err);
//             return res.status(500).json({
//                 status: "Error",
//                 message: "Database error",
//             });
//         }
//     }
// );

// module.exports = router;