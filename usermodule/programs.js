// const express = require("express");
// const dbconnect = require("../dbconnection");
// const verifytoken = require("../tokenverify");

// const router = express.Router()



// // //get program name
// // router.get("/getprograms", verifytoken.verifyToken, (req, res) => {
// //   const query = "SELECT pgm_id,pgm_menu,pgm_icon,pgm_parent, pgm_url FROM programs_tbl where pgm_status=1";
// //   jwt.verify(req.session.token, "secretkey", (err, authData) => {
// //     if (err) {
// //       res.sendStatus(403);
// //     } else {
// //       dbconnect.query(query,
// //         (error, result) => {
// //           if (!result) {
// //             res.json({ status: error });
// //           } else {
// //             res.json({ response: result, authData });
// //           }
// //         });
// //     }
// //   });
// // });

// // add menu
// router.post(
//   "/addmenu",
//   verifytoken.verifyToken,
//   (req, res) => {
//     const query =
//       "INSERT INTO programs_tbl (pgm_menu, pgm_url, pgm_icon, pgm_parent,pgm_parentname, pgm_serial, pgm_crtdby)SELECT ?, ?, ?,?, ?, IFNULL(MAX(pgm_serial), 0) + 1, ? FROM ddchr_programs_tbl";
//     // "INSERT INTO ddchr_programs_tbl (pgm_menu,pgm_url,pgm_icon,pgm_parent,pgm_crtdby) VALUES(?,?,?,?,?)";
//     jwt.verify(req.session.token, "secretkey", (err, authData) => {
//       if (err) {
//         res.sendStatus(403);
//       } else {
//         dbconnect.query(
//           query,
//           [
//             req.body.pgm_menu,
//             req.body.pgm_url,
//             req.body.pgm_icon,
//             req.body.pgm_parent,
//             req.body.pgm_parentname,
//             req.body.pgm_crtdby
//           ],
//           (error, result) => {
//             if (!result) {
//               res.json({ status: err });
//             } else {
//               res.json({ status: "success" });
//             }
//           }
//         );
//       }
//     });
//   }
// );

// //list menu
// // router.get("/findallmenu", verifytoken.verifyToken, (req, res) => {
// //   const query =
// //     "SELECT * FROM ddchr_programs_tbl";
// //   jwt.verify(req.token, "secretkey", (err, authData) => {
// //     if (err) {
// //       res.sendStatus(403);
// //     } else {
// //       dbconnect.query(query, (error, result) => {
// //         if (!result) {
// //           res.json({ status: "Not Found" });
// //         } else {
// //           res.json({ response: result, authData });
// //         }
// //       });
// //     }
// //   });
// // });


// // router.get("/editmenu/:pgm_id", verifytoken.verifyToken, (req, res) => {
// //   const query = "SELECT * FROM ddchr_programs_tbl WHERE pgm_id=?";
// //   jwt.verify(req.session.token, "secretkey", (err, authData) => {
// //     if (err) {
// //       res.sendStatus(403);
// //     } else {
// //       dbconnect.query(query, [req.params.pgm_id], (error, result) => {
// //         if (result.length == 0) {
// //           res.json({ status: "Not Found" });
// //         } else {
// //           res.json({ response: result, authData });
// //         }
// //       });
// //     }
// //   });
// // });

// // update  groups
// // router.post("/updatemenu", verifytoken.verifyToken, (req, res) => {
// //   const query =
// //     "UPDATE ddchr_programs_tbl SET pgm_menu=?,pgm_url =?,pgm_icon=?,pgm_serial=?, pgm_parent=?,pgm_parentname=?, pgm_status=?, pgm_updtby=? WHERE pgm_id=?";
// //   jwt.verify(req.session.token, "secretkey", (err, authData) => {
// //     if (err) {
// //       res.sendStatus(403);
// //     } else {
// //       dbconnect.query(
// //         query,
// //         [
// //           req.body.pgm_menu,
// //           req.body.pgm_url,
// //           req.body.pgm_icon,
// //           req.body.pgm_serial,
// //           req.body.pgm_parent,
// //           req.body.pgm_parentname,
// //           req.body.pgm_status,
// //           req.body.pgm_updtby,
// //           req.body.pgm_id,
// //         ],
// //         (error, result) => {
// //           if (!result) {
// //             res.json({ status: err });
// //           } else {
// //             res.json({ status: "success" });
// //           }
// //         }
// //       );
// //     }
// //   });
// // });

// // Delete 
// // router.post(
// //   "/deletemenu/:pgm_id",
// //   verifytoken.verifyToken,
// //   (req, res) => {
// //     const query = "DELETE FROM ddchr_programs_tbl WHERE pgm_id=?";
// //     jwt.verify(req.session.token, "secretkey", (err, authData) => {
// //       if (err) {
// //         res.sendStatus(403);
// //       } else {
// //         dbconnect.query(query, [req.params.pgm_id], (error, result) => {
// //           if (!result) {
// //             res.json({ status: "Not Found" });
// //           } else {
// //             res.json({ status: "deleted" });
// //           }
// //         });
// //       }
// //     });
// //   }
// // );

// router.get("/getprogramtree", verifytoken.verifyToken, (req, res) => {
//   const query = `
//     WITH RECURSIVE treeview (
//       pgm_id, pgm_menu, pgm_url, pgm_icon, pgm_parent, pgm_parentname,
//       pgm_serial, seq, pgm_status
//     ) AS (
//       SELECT 
//         p.pgm_id, p.pgm_menu, p.pgm_url, p.pgm_icon, p.pgm_parent,CAST('#' AS CHAR) AS pgm_parentname, p.pgm_serial, CAST(p.pgm_id AS CHAR) AS seq, p.pgm_status
//       FROM ddchr_programs_tbl p WHERE p.pgm_status = 1 AND p.pgm_parent = 0
//       UNION ALL
//       SELECT 
//         y.pgm_id, y.pgm_menu, y.pgm_url, y.pgm_icon, y.pgm_parent,
//         (SELECT x.pgm_menu FROM programs_tbl x WHERE x.pgm_id = y.pgm_parent) AS pgm_parentname,
//         y.pgm_serial,
//         CONCAT(tv.seq, '_', CAST(y.pgm_id AS CHAR)) AS seq,
//         y.pgm_status
//       FROM programs_tbl y
//       JOIN treeview tv ON y.pgm_parent = tv.pgm_id
//       WHERE y.pgm_status = 1
//     )
//     SELECT * FROM treeview
//     ORDER BY seq, pgm_serial;
//   `;
//   jwt.verify(req.session.token, "secretkey", (err, authData) => {
//     if (err) {
//       res.sendStatus(403);
//     } else {
//       dbconnect.query(query, (error, result) => {
//         if (error) {
//           console.error("Query Error: ", error);
//           res.json({ status: error });
//         } else {
//           res.json({ response: result, authData });
//         }
//       });
//     }
//   });
// });

// router.post("/addprogram", verifytoken.verifyToken, (req, res) => {
//   const { userpgm_pgm, userpgm_programs, userpgm_program_names, userpgm_crtdby } = req.body;
//   const checkQuery = "SELECT * FROM ddchr_userprograms_tbl WHERE userpgm_pgm = ?";
//   const insertQuery = `
//     INSERT INTO ddchr_userprograms_tbl 
//       (userpgm_pgm, userpgm_programs, userpgm_program_names, userpgm_crtdby) 
//     VALUES (?, ?, ?, ?)
//   `;
//   dbconnect.query(checkQuery, [userpgm_pgm], (checkErr, checkRes) => {
//     if (checkErr) {
//       console.error("Check error:", checkErr);
//       return res.status(500).json({ status: "error", message: "Database error" });
//     }
//     if (checkRes.length > 0) {
//       return res.json({ status: "exists", message: "Programs already assigned to this role." });
//     }
//     dbconnect.query(insertQuery, [userpgm_pgm, userpgm_programs, userpgm_program_names, userpgm_crtdby], (insertErr, insertRes) => {
//       if (insertErr) {
//         console.error("Insert error:", insertErr);
//         return res.status(500).json({ status: "error", message: "Failed to insert" });
//       }
//       return res.json({ status: "success" });
//     });
//   });
// });

// //list program
// router.get("/findallprogram", verifytoken.verifyToken, (req, res) => {
//   const query =
//     "SELECT a.*, b.role_name FROM ddchr_userprograms_tbl a LEFT JOIN ddchr_roles b ON b.role_id=a.userpgm_pgm";
//   jwt.verify(req.token, "secretkey", (err, authData) => {
//     if (err) {
//       res.sendStatus(403);
//     } else {
//       dbconnect.query(query, (error, result) => {
//         if (!result) {
//           res.json({ status: "Not Found" });
//         } else {
//           res.json({ response: result, authData });
//         }
//       });
//     }
//   });
// });

// router.get("/editpgm/:userpgm_id", verifytoken.verifyToken, (req, res) => {
//   const query = "SELECT * FROM ddchr_userprograms_tbl WHERE userpgm_id=?";
//   jwt.verify(req.session.token, "secretkey", (err, authData) => {
//     if (err) {
//       res.sendStatus(403);
//     } else {
//       dbconnect.query(query, [req.params.userpgm_id], (error, result) => {
//         if (result.length == 0) {
//           res.json({ status: "Not Found" });
//         } else {
//           res.json({ response: result, authData });
//         }
//       });
//     }
//   });
// });

// router.post("/updateprogram", verifytoken.verifyToken, (req, res) => {
//   const query =
//     "UPDATE ddchr_userprograms_tbl SET userpgm_pgm=?,userpgm_programs =?,userpgm_program_names=?,userpgm_updby=? WHERE userpgm_id=?";
//   jwt.verify(req.session.token, "secretkey", (err, authData) => {
//     if (err) {
//       res.sendStatus(403);
//     } else {
//       dbconnect.query(
//         query,
//         [
//           req.body.userpgm_pgm,
//           req.body.userpgm_programs,
//           req.body.userpgm_program_names,
//           req.body.userpgm_updby,
//           req.body.userpgm_id,
//         ],
//         (error, result) => {
//           if (!result) {
//             res.json({ status: err });
//           } else {
//             res.json({ status: "success" });
//           }
//         }
//       );
//     }
//   });
// });

// router.post(
//   "/deleteprogram/:userpgm_id",
//   verifytoken.verifyToken,
//   (req, res) => {
//     const query = "DELETE FROM ddchr_userprograms_tbl WHERE userpgm_id=?";
//     jwt.verify(req.session.token, "secretkey", (err, authData) => {
//       if (err) {
//         res.sendStatus(403);
//       } else {
//         dbconnect.query(query, [req.params.userpgm_id], (error, result) => {
//           if (!result) {
//             res.json({ status: "Not Found" });
//           } else {
//             res.json({ status: "deleted" });
//           }
//         });
//       }
//     });
//   }
// );

// module.exports = router;
