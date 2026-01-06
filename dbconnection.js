const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  // host: "127.0.0.1",
  host:"192.168.0.187",

  user: "root",
  password: "",
  database: "ddcmarketing",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

/**
 * Execute a SQL query safely
 */
async function query(sql, params = []) {
  try {
    const [rows] = await pool.execute(sql, params);
    return rows;
  } catch (err) {
    console.error("DB Query Error:", err.message);
    throw err;
  }
}

module.exports = { query };
