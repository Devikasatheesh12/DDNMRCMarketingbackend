const mysql = require("mysql");

const db_config = {
  host: "127.0.0.1",
  user: "root",
  password: "password",
  database: "ddcmarketing",
  multipleStatements: true,
  connectionLimit: 10
};

const pool = mysql.createPool(db_config);

pool.getConnection((err, connection) => {
  if (err) {
    console.error(" MySQL connection error:", err.message);
    return;
  }
  console.log(" MySQL connected successfully");
  connection.release();
});


module.exports = pool;


module.exports.query = function (sql, params = []) {
  return new Promise((resolve, reject) => {
    pool.query(sql, params, (err, result) => {
      if (err) {
        console.error("DB Query Error:", err);
        return reject(err);
      }
      resolve(result);
    });
  });
};
