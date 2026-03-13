import express from "express";
import cors from "cors";
import path from "path";
import basepage from "./loginmodule/login.js";
import userpage from "./usermodule/usermodule.js";
import menupage from "./usermodule/menu.js";
import programpage from "./usermodule/programs.js";
import staffpage from "./staffmodule/staff.js";
import doctorpage from "./doctormodule/doctormodule.js";
import appointpage from "./appointments/appointments.js";
import hospitalpage from "./hospital/hospital.js";
import livetrackpage from "./livetrack/livetrack.js";
import reportpage from "./livetrack/report.js";
import sessionspage from "./sessionsmodule/sessions.js";
import areapage from "./area/area.js";
import regionpage from "./area/region.js";
import clinicpage from "./clinics/clinics.js";

const app = express();

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      // "http://192.168.0.187:3000",
    ],
    credentials: true,
  })
);
// app.use(
//   cors({
//     origin: [
//       "http://localhost:3000",
//       "http://66.116.206.254:3000",
//       "http://66.116.206.254",
//       "https://ddcpharmacy.com"
//     ],
//     credentials: true,
//   })
// );

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount routes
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
app.use("/clinic", clinicpage);
app.use("/region", regionpage);
app.use("/report", reportpage);
app.use(
  "/reports",
  express.static(path.join(process.cwd(), "uploads/reports"))
);

// app.use(
//   "/ddcMarketing/reports",
//   express.static(path.join(process.cwd(), "uploads/reports"))
// );

app.listen(7500, () => {
  console.log("🚀 Server started on port 7500");
});
