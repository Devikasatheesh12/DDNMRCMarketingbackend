import express from "express";
import dbconnect from "../dbconnection.js";
import verifytoken from "../tokenverify.js";

const router = express.Router();

/**
 * HAVERSINE FORMULA - Calculate distance between two GPS coordinates
 * Returns distance in kilometers
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return distance; // in kilometers
}

/**
 * Calculate total distance for a set of location points
 * Returns object with distance in km and miles
 */
function calculateTotalDistance(locations) {
    if (!locations || locations.length < 2) {
        return { km: 0, miles: 0, points: locations?.length || 0 };
    }

    let totalDistanceKm = 0;

    for (let i = 1; i < locations.length; i++) {
        const prev = locations[i - 1];
        const curr = locations[i];

        if (prev.lat && prev.lng && curr.lat && curr.lng) {
            const segmentDistance = calculateDistance(
                parseFloat(prev.lat),
                parseFloat(prev.lng),
                parseFloat(curr.lat),
                parseFloat(curr.lng)
            );
            totalDistanceKm += segmentDistance;
        }
    }

    return {
        km: parseFloat(totalDistanceKm.toFixed(2)),
        miles: parseFloat((totalDistanceKm * 0.621371).toFixed(2)),
        points: locations.length
    };
}

router.get(
    "/getstafflocations",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const query = `
                SELECT 
                    staff_id,
                    staff_name,
                    staff_coord
                FROM staff_table
                WHERE staff_coord IS NOT NULL
                  AND staff_coord != ''
            `;

            const rows = await dbconnect.query(query);

            const locations = rows
                .map((row) => {
                    if (!row.staff_coord.includes(",")) return null;

                    const [lat, lng] = row.staff_coord.split(",");

                    return {
                        staff_id: row.staff_id,
                        staff_name: row.staff_name,
                        latitude: Number(lat.trim()),
                        longitude: Number(lng.trim()),
                    };
                })
                .filter(Boolean);

            return res.json({
                status: "Success",
                data: locations,
            });
        } catch (err) {
            console.error("Staff location fetch error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);

router.get(
    "/getstaffwithsessions",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const userId = req.user?.user_id || req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    status: "Unauthorized",
                    message: "User ID not found in token",
                });
            }

            // ── Step 1: get the requesting user's role ────────────────────
            const userResult = await dbconnect.query(
                `SELECT user_role FROM user_table WHERE user_id = ?`,
                [userId]
            );

            if (!userResult || userResult.length === 0) {
                return res.status(404).json({
                    status: "Failed",
                    message: "User not found",
                });
            }

            const userRole = userResult[0].user_role;

            // ── Base SELECT (shared across all roles) ─────────────────────
            // work_sessions.user_id = staff_table.staff_id
            const baseSelect = `
                SELECT DISTINCT
                    s.staff_id,
                    s.staff_name
                FROM staff_table s
                INNER JOIN work_sessions ws ON ws.user_id = s.staff_id
            `;

            let rows = [];

            // ── Role 1 / 2: Admin / Super Admin
            if (userRole === 1 || userRole === 2) {
                rows = await dbconnect.query(
                    baseSelect + ` ORDER BY s.staff_name ASC`
                );
            }

            // ── Role 3: Regional Manager 

            else if (userRole === 3) {
                const regionRows = await dbconnect.query(
                    `SELECT region_id FROM region_tbl WHERE region_manager = ?`,
                    [userId]
                );

                if (!regionRows || regionRows.length === 0) {
                    return res.json({ status: "Success", data: [] });
                }

                const regionIds = regionRows.map(r => r.region_id);
                const placeholders = regionIds.map(() => "?").join(", ");

                rows = await dbconnect.query(
                    baseSelect +
                    ` WHERE s.staff_region IN (${placeholders})
                      ORDER BY s.staff_name ASC`,
                    regionIds
                );
            }

            // ── Role 4: Area Manager ──────────────────────────────────────
            else if (userRole === 4) {
                const areaRows = await dbconnect.query(
                    `SELECT area_id FROM area_tbl WHERE area_manager = ?`,
                    [userId]
                );

                if (!areaRows || areaRows.length === 0) {
                    return res.json({ status: "Success", data: [] });
                }

                const areaIds = areaRows.map(r => r.area_id);


                const allRows = await Promise.all(
                    areaIds.map(areaId =>
                        dbconnect.query(
                            baseSelect +
                            ` WHERE FIND_IN_SET(?, s.staff_area) > 0`,
                            [String(areaId)]
                        )
                    )
                );

                // Flatten + deduplicate by staff_id
                const seen = new Set();
                rows = allRows.flat().filter(r => {
                    if (seen.has(r.staff_id)) return false;
                    seen.add(r.staff_id);
                    return true;
                });

                rows.sort((a, b) => a.staff_name.localeCompare(b.staff_name));
            }

            // ── Role 5: Field Staff → only themselves ─────────────────────
            else if (userRole === 5) {
                const staffRow = await dbconnect.query(
                    `SELECT staff_id FROM staff_table WHERE staff_userid = ?`,
                    [userId]
                );

                if (!staffRow || staffRow.length === 0) {
                    return res.json({ status: "Success", data: [] });
                }

                rows = await dbconnect.query(
                    baseSelect + ` WHERE s.staff_id = ?`,
                    [staffRow[0].staff_id]
                );
            }

            return res.json({
                status: "Success",
                data: rows,
            });

        } catch (err) {
            console.error("Fetch staff with sessions error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error: " + err.message,
            });
        }
    }
);


/**
 * Get ALL work sessions for a specific staff member
 * NOW INCLUDES: Distance calculation for each session
 */
router.get(
    "/getstaffsessions/:staffId",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { staffId } = req.params;

            const query = `
                SELECT 
                    ws.id,
                    ws.start_time,
                    ws.end_time,
                    ws.user_id,
                    s.staff_name,
                    CASE 
                        WHEN ws.end_time IS NULL THEN 'active'
                        ELSE 'completed'
                    END as status
                FROM work_sessions ws
                INNER JOIN staff_table s ON ws.user_id = s.staff_id
                WHERE ws.user_id = ?
                ORDER BY ws.start_time DESC
                LIMIT 100
            `;

            const sessions = await dbconnect.query(query, [staffId]);

            // Calculate distance for each session
            const sessionsWithDistance = await Promise.all(
                sessions.map(async (session) => {
                    const locationsQuery = `
                        SELECT lat, lng, device_timestamp
                        FROM location_points
                        WHERE session_id = ?
                        ORDER BY device_timestamp ASC
                    `;

                    const locations = await dbconnect.query(locationsQuery, [session.id]);
                    const distanceData = calculateTotalDistance(locations);

                    return {
                        ...session,
                        distance_km: distanceData.km,
                        distance_miles: distanceData.miles,
                        location_points: distanceData.points
                    };
                })
            );

            console.log(`Found ${sessionsWithDistance.length} sessions for staff ${staffId}`);

            return res.json({
                status: "Success",
                data: sessionsWithDistance,
            });
        } catch (err) {
            console.error("Fetch sessions error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error: " + err.message,
            });
        }
    }
);

/**
 * Get the path (location points) for a specific work session
 * NOW INCLUDES: Detailed distance breakdown
 */
router.get(
    "/getsessionpath/:sessionId",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { sessionId } = req.params;

            // Get session details
            const sessionQuery = `
                SELECT 
                    ws.id,
                    ws.start_time,
                    ws.end_time,
                    ws.user_id,
                    s.staff_name
                FROM work_sessions ws
                INNER JOIN staff_table s ON ws.user_id = s.staff_id
                WHERE ws.id = ?
            `;

            const sessionResult = await dbconnect.query(sessionQuery, [sessionId]);

            if (!sessionResult || sessionResult.length === 0) {
                return res.status(404).json({
                    status: "Error",
                    message: "Session not found",
                });
            }

            const session = sessionResult[0];

            // Get location points for this session
            const locationsQuery = `
                SELECT 
                    id,
                    lat,
                    lng,
                    device_timestamp,
                    session_id
                FROM location_points
                WHERE session_id = ?
                ORDER BY device_timestamp ASC
            `;

            const locations = await dbconnect.query(locationsQuery, [sessionId]);

            console.log(`Found ${locations.length} location points for session ${sessionId}`);

            // Calculate distance
            const distanceData = calculateTotalDistance(locations);

            // Calculate duration
            let duration = "N/A";
            let durationMinutes = 0;

            if (session.start_time) {
                if (session.end_time) {
                    const start = new Date(session.start_time);
                    const end = new Date(session.end_time);
                    const diffMs = end - start;
                    const hours = Math.floor(diffMs / (1000 * 60 * 60));
                    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                    duration = `${hours}h ${minutes}m`;
                    durationMinutes = Math.floor(diffMs / (1000 * 60));
                } else {
                    const start = new Date(session.start_time);
                    const now = new Date();
                    const diffMs = now - start;
                    const hours = Math.floor(diffMs / (1000 * 60 * 60));
                    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                    duration = `${hours}h ${minutes}m (ongoing)`;
                    durationMinutes = Math.floor(diffMs / (1000 * 60));
                }
            }

            // Calculate average speed (if session has ended)
            // let avgSpeed = null;
            // if (session.end_time && durationMinutes > 0 && distanceData.km > 0) {
            //     avgSpeed = {
            //         kmh: parseFloat((distanceData.km / (durationMinutes / 60)).toFixed(2)),
            //         mph: parseFloat((distanceData.miles / (durationMinutes / 60)).toFixed(2))
            //     };
            // }

            return res.json({
                status: "Success",
                data: {
                    session_id: session.id,
                    staff_name: session.staff_name,
                    start_time: session.start_time,
                    end_time: session.end_time,
                    duration: duration,
                    duration_minutes: durationMinutes,
                    locations: locations,
                    is_active: !session.end_time,
                    distance: {
                        km: distanceData.km,
                        miles: distanceData.miles,
                        points: distanceData.points
                    },
                    // average_speed: avgSpeed
                },
            });
        } catch (err) {
            console.error("Fetch session path error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error: " + err.message,
            });
        }
    }
);

/**
 * NEW ENDPOINT: Get distance statistics for a staff member
 * Returns total distance, average per session, date range stats
 */
router.get(
    "/getstaffdistancestats/:staffId",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const { staffId } = req.params;
            const { startDate, endDate } = req.query;

            // Build date filter
            let dateFilter = "";
            const params = [staffId];

            if (startDate && endDate) {
                dateFilter = "AND ws.start_time BETWEEN ? AND ?";
                params.push(startDate, endDate);
            }

            // Get all sessions for the staff
            const sessionsQuery = `
                SELECT 
                    ws.id,
                    ws.start_time,
                    ws.end_time
                FROM work_sessions ws
                WHERE ws.user_id = ?
                ${dateFilter}
                ORDER BY ws.start_time DESC
            `;

            const sessions = await dbconnect.query(sessionsQuery, params);

            let totalDistance = 0;
            let completedSessions = 0;
            const sessionDistances = [];

            // Calculate distance for each session
            for (const session of sessions) {
                const locationsQuery = `
                    SELECT lat, lng, device_timestamp
                    FROM location_points
                    WHERE session_id = ?
                    ORDER BY device_timestamp ASC
                `;

                const locations = await dbconnect.query(locationsQuery, [session.id]);
                const distanceData = calculateTotalDistance(locations);

                totalDistance += distanceData.km;

                if (session.end_time) {
                    completedSessions++;
                }

                sessionDistances.push({
                    session_id: session.id,
                    start_time: session.start_time,
                    end_time: session.end_time,
                    distance_km: distanceData.km,
                    distance_miles: distanceData.miles,
                    points: distanceData.points
                });
            }

            const avgDistance = completedSessions > 0
                ? (totalDistance / completedSessions).toFixed(2)
                : 0;

            return res.json({
                status: "Success",
                data: {
                    staff_id: staffId,
                    total_sessions: sessions.length,
                    completed_sessions: completedSessions,
                    total_distance: {
                        km: parseFloat(totalDistance.toFixed(2)),
                        miles: parseFloat((totalDistance * 0.621371).toFixed(2))
                    },
                    average_distance_per_session: {
                        km: parseFloat(avgDistance),
                        miles: parseFloat((avgDistance * 0.621371).toFixed(2))
                    },
                    sessions: sessionDistances
                }
            });
        } catch (err) {
            console.error("Fetch distance stats error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error: " + err.message,
            });
        }
    }
);

/**
 * NEW ENDPOINT: Get all sessions summary with distance
 */
router.get(
    "/getallsessionssummary",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const query = `
                SELECT 
                    ws.id,
                    ws.start_time,
                    ws.end_time,
                    ws.user_id,
                    s.staff_name,
                    COUNT(lp.id) as point_count,
                    MIN(lp.device_timestamp) as first_point_time,
                    MAX(lp.device_timestamp) as last_point_time,
                    CASE 
                        WHEN ws.end_time IS NULL THEN 'active'
                        ELSE 'completed'
                    END as status
                FROM work_sessions ws
                INNER JOIN staff_table s ON ws.user_id = s.staff_id
                LEFT JOIN location_points lp ON ws.id = lp.session_id
                WHERE ws.start_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                GROUP BY ws.id, ws.start_time, ws.end_time, ws.user_id, s.staff_name
                ORDER BY ws.start_time DESC
                LIMIT 100
            `;

            const sessions = await dbconnect.query(query);

            // Add distance to each session
            const sessionsWithDistance = await Promise.all(
                sessions.map(async (session) => {
                    const locationsQuery = `
                        SELECT lat, lng
                        FROM location_points
                        WHERE session_id = ?
                        ORDER BY device_timestamp ASC
                    `;

                    const locations = await dbconnect.query(locationsQuery, [session.id]);
                    const distanceData = calculateTotalDistance(locations);

                    return {
                        ...session,
                        distance_km: distanceData.km,
                        distance_miles: distanceData.miles
                    };
                })
            );

            return res.json({
                status: "Success",
                data: sessionsWithDistance,
            });
        } catch (err) {
            console.error("Fetch sessions summary error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);

router.get(
    "/gettodayactivesessions",
    verifytoken.verifyToken,
    async (req, res) => {
        try {
            const query = `
                SELECT 
                    ws.id,
                    ws.start_time,
                    ws.end_time,
                    ws.user_id,
                    s.staff_name,
                    s.staff_coord as current_location
                FROM work_sessions ws
                INNER JOIN staff_table s ON ws.user_id = s.staff_id
                WHERE DATE(ws.start_time) = CURDATE()
                  AND ws.end_time IS NULL
                ORDER BY ws.start_time DESC
            `;

            const activeSessions = await dbconnect.query(query);

            const sessionsWithPaths = await Promise.all(
                activeSessions.map(async (session) => {
                    const pathQuery = `
                        SELECT 
                            lat,
                            lng,
                            device_timestamp
                        FROM location_points
                        WHERE session_id = ?
                        ORDER BY device_timestamp DESC
                        LIMIT 100
                    `;

                    const pathPoints = await dbconnect.query(pathQuery, [session.id]);
                    const reversedPoints = pathPoints.reverse();
                    const distanceData = calculateTotalDistance(reversedPoints);

                    return {
                        ...session,
                        path_points: reversedPoints,
                        distance_km: distanceData.km,
                        distance_miles: distanceData.miles
                    };
                })
            );

            return res.json({
                status: "Success",
                data: sessionsWithPaths,
            });
        } catch (err) {
            console.error("Fetch today's active sessions error:", err);
            return res.status(500).json({
                status: "Error",
                message: "Database error",
            });
        }
    }
);

router.get("/active-users", verifytoken.verifyToken, async (req, res) => {
    try {
        const userId = req.user?.user_id || req.user?.id;

        if (!userId) {
            return res.status(401).json({ status: "Unauthorized", message: "User ID not found in token" });
        }

        // Get the requesting user's role and staff profile
        const userResult = await dbconnect.query(
            `SELECT u.user_role, s.staff_region, s.staff_area, s.staff_id
             FROM user_table u
             LEFT JOIN staff_table s ON u.user_id = s.staff_userid
             WHERE u.user_id = ?`,
            [userId]
        );

        if (!userResult || userResult.length === 0) {
            return res.status(404).json({ status: "Failed", message: "User not found" });
        }

        const { user_role: userRole, staff_region: staffRegion, staff_area: staffArea, staff_id: staffId } = userResult[0];

        // Base query — same shape as original (session_id, user_id, staff_name, lat, lng, device_timestamp)
        const baseQuery = `
            SELECT 
                ws.id          AS session_id,
                ws.user_id,
                s.staff_name,
                lp.lat,
                lp.lng,
                lp.device_timestamp
            FROM work_sessions ws
            INNER JOIN staff_table s ON ws.user_id = s.staff_id
            INNER JOIN location_points lp ON lp.session_id = ws.id
            WHERE ws.end_time IS NULL
              AND lp.device_timestamp = (
                  SELECT MAX(device_timestamp)
                  FROM location_points
                  WHERE session_id = ws.id
              )
        `;

        let rows = [];

        // ── Role 1 / 2: Admin / Super Admin 
        if (userRole === 1 || userRole === 2) {
            rows = await dbconnect.query(baseQuery + ` ORDER BY s.staff_name ASC`);
        }

        // ── Role 3: Regional Manager 
        else if (userRole === 3) {
            if (!staffRegion) return res.json({ status: "Success", data: [] });

            rows = await dbconnect.query(
                baseQuery + ` AND s.staff_region = ? ORDER BY s.staff_name ASC`,
                [staffRegion]
            );
        }

        else if (userRole === 4) {
            const areaRows = await dbconnect.query(
                `SELECT area_id FROM area_tbl WHERE area_manager = ?`,
                [userId]
            );

            if (!areaRows || areaRows.length === 0) {
                return res.json({ status: "Success", data: [] });
            }

            const areaIds = areaRows.map(r => r.area_id);

            const allRows = await Promise.all(
                areaIds.map(areaId =>
                    dbconnect.query(
                        baseQuery + ` AND FIND_IN_SET(?, s.staff_area) > 0 ORDER BY s.staff_name ASC`,
                        [String(areaId)]
                    )
                )
            );


            const seen = new Set();
            rows = allRows.flat().filter(r => {
                if (seen.has(r.session_id)) return false;
                seen.add(r.session_id);
                return true;
            });

            rows.sort((a, b) => a.staff_name.localeCompare(b.staff_name));
        }
        // ── Role 5: Field Staff 
        else if (userRole === 5) {
            if (!staffId) return res.json({ status: "Success", data: [] });

            rows = await dbconnect.query(
                baseQuery + ` AND ws.user_id = ?`,
                [staffId]
            );
        }

        return res.json({ status: "Success", data: rows });

    } catch (err) {
        console.error("Active users fetch error:", err);
        return res.status(500).json({ status: "Error", message: "Database error" });
    }
});

router.get("/session-live-path/:sessionId", verifytoken.verifyToken, async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = req.user?.user_id || req.user?.id;

        const userResult = await dbconnect.query(
            `SELECT u.user_role, s.staff_region, s.staff_area, s.staff_id
             FROM user_table u
             LEFT JOIN staff_table s ON u.user_id = s.staff_userid
             WHERE u.user_id = ?`,
            [userId]
        );
        if (!userResult || userResult.length === 0) {
            return res.status(404).json({ status: "Failed", message: "User not found" });
        }

        const { user_role: userRole, staff_region: staffRegion, staff_area: staffArea, staff_id: staffId } = userResult[0];

        const sessionResult = await dbconnect.query(
            `SELECT ws.id, ws.user_id, s.staff_region, s.staff_area
             FROM work_sessions ws
             INNER JOIN staff_table s ON ws.user_id = s.staff_id
             WHERE ws.id = ?`,
            [sessionId]
        );
        if (!sessionResult || sessionResult.length === 0) {
            return res.status(404).json({ status: "Error", message: "Session not found" });
        }

        const session = sessionResult[0];
        let allowed = false;

        if (userRole === 1 || userRole === 2) {
            allowed = true;
        } else if (userRole === 3) {
            allowed = session.staff_region === staffRegion;
        } else if (userRole === 4) {
            const myAreas = (staffArea || '').split(',').map(id => id.trim()).filter(Boolean);
            const sessionAreas = (session.staff_area || '').split(',').map(id => id.trim()).filter(Boolean);
            allowed = myAreas.some(id => sessionAreas.includes(id));
        } else if (userRole === 5) {
            allowed = session.user_id === staffId;
        }

        if (!allowed) {
            return res.status(403).json({ status: "Forbidden", message: "You are not authorized to view this session." });
        }

        const points = await dbconnect.query(
            `SELECT lat, lng, device_timestamp FROM location_points WHERE session_id = ? ORDER BY device_timestamp ASC`,
            [sessionId]
        );
        const distanceData = calculateTotalDistance(points);

        return res.json({ status: "Success", data: { points, distance: distanceData } });
    } catch (err) {
        console.error("Live path fetch error:", err);
        return res.status(500).json({ status: "Error", message: "Database error" });
    }
});

export default router;