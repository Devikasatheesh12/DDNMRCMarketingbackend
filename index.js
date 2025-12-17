const express = require("express");
const app = express();
const cookieParser = require("cookie-parser");
const cors = require("cors");
app.use(cors({
  origin: [
    "http://localhost:3000",
  ],
  credentials: true
}));
const basepage = require("./loginmodule/login");


app.use(cookieParser());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/", basepage);

app.listen(7500, () => console.log("Server started to listen to port 7500"));
