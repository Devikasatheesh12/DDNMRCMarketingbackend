const express = require("express");
const dbconnect = require("../dbconnection");
const verifytoken = require("../tokenverify");

const router = express.Router();

router.post("/start", verifytoken.verifyToken, async (req, res) => {
  console.log('req.user:', req.user);
  const userId = req.user.id;

  const active = await dbconnect.query(
    "SELECT id FROM work_sessions WHERE user_id = ? AND status = 'active'",
    [userId]
  );

  if (active.length > 0) {
    return res.status(409).json({ message: "Session already active" });
  }

  const result = await dbconnect.query(
    "INSERT INTO work_sessions (user_id, start_time) VALUES (?, NOW())",
    [userId]
  );

  res.json({ sessionId: result.insertId });
});

router.get("/active", verifytoken.verifyToken, async (req, res) => {
  const userId = req.user.id;

  const rows = await dbconnect.query(
    "SELECT id, start_time FROM work_sessions WHERE user_id = ? AND status = 'active'",
    [userId]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: "No active session" });
  }

  const session = rows[0];
  res.json({
    sessionId: session.id,
    startedAt: session.start_time
  });
});

router.post("/stop", verifytoken.verifyToken, async (req, res) => {
  const userId = req.user.id;

  const rows = await dbconnect.query(
    "SELECT id, start_time FROM work_sessions WHERE user_id = ? AND status = 'active'",
    [userId]
  );

  if (rows.length === 0) {
    return res.status(400).json({ message: "No active session" });
  }

  const session = rows[0];

  await dbconnect.query(
    "UPDATE work_sessions SET status = 'completed', end_time = NOW() WHERE id = ?",
    [session.id]
  );

  res.json({
    sessionId: session.id,
    startedAt: session.start_time,
    endedAt: new Date()
  });
});

router.post("/locations/bulk", verifytoken.verifyToken, async (req, res) => {
  const userId = req.user.id;
  const { sessionId, points } = req.body;

  if (!sessionId || !Array.isArray(points) || points.length === 0) {
    return res.status(400).json({ message: "Invalid payload" });
  }

  const sessions = await dbconnect.query(
    "SELECT id FROM work_sessions WHERE id = ? AND user_id = ? AND status = 'active'",
    [sessionId, userId]
  );

  if (sessions.length === 0) {
    return res.status(403).json({ message: "Invalid or inactive session" });
  }

  const values = points.map(p => [
    sessionId,
    p.lat,
    p.lng,
    p.accuracy,
    p.speed ?? null,
    p.heading ?? null,
    p.timestamp
  ]);

  const sql = `
    INSERT IGNORE INTO location_points
    (session_id, lat, lng, accuracy, speed, heading, device_timestamp)
    VALUES ?
  `;

  const result = await dbconnect.query(sql, [values]);

  // Get the last (latest) location point
  const lastPoint = points[points.length - 1];

  // Fetch user_id from the session and update staff_coord in staff table
  const sessionData = await dbconnect.query(
    "SELECT user_id FROM work_sessions WHERE id = ?",
    [sessionId]
  );

  if (sessionData.length > 0) {
    const staffUserId = sessionData[0].user_id;
    const staffCoord = `${lastPoint.lat},${lastPoint.lng}`;

    await dbconnect.query(
      "UPDATE staff_table SET staff_coord = ? WHERE staff_userid = ?",
      [staffCoord, staffUserId]
    );
  }

  res.json({
    received: points.length,
    inserted: result.affectedRows
  });
});

module.exports = router;