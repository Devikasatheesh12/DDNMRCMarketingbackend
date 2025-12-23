const jwt = require("jsonwebtoken");

/**
 * JWT Authentication Middleware
 */
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.sendStatus(403);
  }

  const parts = authHeader.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return res.sendStatus(403);
  }

  const token = parts[1];

  jwt.verify(
    token,
    process.env.JWT_SECRET || "secretkey",
    (err, decoded) => {
      if (err) {
        return res.sendStatus(403);
      }

      // Attach trusted payload
      req.user = decoded;

      return next();
    }
  );
}

module.exports = { verifyToken };
