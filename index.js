const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// REMOVE sessions completely (you are using JWT)
const basepage = require("./loginmodule/login");
const userpage = require("./usermodule/usermodule");
const menupage = require("./usermodule/menu");

// Mount with prefixes (IMPORTANT)
app.use("/auth", basepage);
app.use("/users", userpage);
app.use("/menu", menupage);

app.listen(7500, () => console.log("Server started on port 7500"));
