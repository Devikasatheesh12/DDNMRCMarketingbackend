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
const programpage = require("./usermodule/programs");
const staffpage = require("./staffmodule/staff");
const doctorpage = require("./doctormodule/doctormodule");
const appointpage = require("./appointments/appointments.js");
const hospitalpage = require("./hospital/hospital.js");
const livetrackpage = require("./livetrack/livetrack.js");
const sessionspage = require("./sessionsmodule/sessions.js")
const areapage = require("./area/area.js")
const regionpage = require("./area/region.js")
const clinicpage = require("./clinics/clinics.js")
// Mount with prefixes (IMPORTANT)
app.use("/auth", basepage);
app.use("/users", userpage);
app.use("/menu", menupage);
app.use("/prog", programpage);
app.use("/staff", staffpage);
app.use("/doctors", doctorpage);
app.use("/appointment", appointpage);
app.use("/hospital", hospitalpage);
app.use("/livetrack", livetrackpage);
app.use("/sessions", sessionspage);
app.use("/area", areapage);
app.use("/clinic",clinicpage);
app.use("/region",regionpage);
app.listen(7500, () => console.log("Server started on port 7500"));
