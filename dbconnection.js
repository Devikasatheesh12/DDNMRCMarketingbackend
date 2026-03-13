import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: "192.168.0.187",
  user: "root",
  password: "",
  database: "ddcmarketing",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function query(sql, params = []) {
  try {
    const [rows] = await pool.query(sql, params);
    return rows;
  } catch (err) {
    console.error("DB Query Error:", err.message);
    throw err;
  }
}

export default {
  query,
};
     