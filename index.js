const express = require("express");
const app = express();
const cookieParser = require("cookie-parser");
const cors = require("cors");
const session = require("express-session"); 
app.use(cors({
  origin: [
    "http://localhost:3000",
  ],
  credentials: true
}));app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({ 
    secret: "secretkey", 
    saveUninitialized: true, 
    resave: true,
    cookie: { secure: false } 
  })
);

const basepage = require("./loginmodule/login");
const userpage = require("./usermodule/usermodule");

app.use(cookieParser());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/", basepage);
app.use("/", userpage);
app.listen(7500, () => console.log("Server started to listen to port 7500"));
