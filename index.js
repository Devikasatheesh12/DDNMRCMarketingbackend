const express = require("express");
const app = express();
// const cookieParser = require("cookie-parser");
// const cors = require("cors");



// app.use(cookieParser());
// app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.listen(7500, () => console.log("Serverhhhh started to listen to port 7500"));
