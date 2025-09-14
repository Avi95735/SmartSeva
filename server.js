const express = require("express");
const path = require("path");
const { Pool } = require("pg");
const multer = require("multer");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const { sendConfirmationEmail } = require("./emailService");

const app = express();
const PORT = 4098;

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "test",
  password: "Ask9572@", 
  port: 5432,
});

pool.connect()
  .then(() => console.log("✅ Connected to PostgreSQL"))
  .catch(err => console.error("❌ DB connection error:", err));

async function ensureTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        department_name TEXT,
        department_id TEXT,
        otp TEXT,
        otp_expires TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS code (
        id SERIAL PRIMARY KEY,
        case_id TEXT UNIQUE,
        subject TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT,
        image_path TEXT,
        mobile_no BIGINT NOT NULL,
        location TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        status TEXT DEFAULT 'Submitted'
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS userlogin (
        id SERIAL PRIMARY KEY,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        gender VARCHAR(20) NOT NULL,
        age INT CHECK (age >= 5 AND age <= 120),
        email_id VARCHAR(100) NOT NULL,
        address VARCHAR(250) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log("✅ Tables ensured");
  } catch (err) {
    console.error("❌ Table creation error:", err);
  }
}

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use("/public", express.static(path.join(__dirname, "views", "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, "uploads");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

function generateCaseId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let id = "CASE-";
  for (let i = 0; i < 6; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

app.get("/", (req, res) => res.render("home"));

app.get("/adminLogin", (req, res) => res.render("adminLogin", { message: null }));

app.post("/adminLogin", async (req, res) => {
  const { name, department_name, department_id } = req.body;
  if (!name || !department_name || !department_id) {
    return res.json({ success: false, message: "All fields are required" });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 5 * 60 * 1000);

  try {
    await pool.query(
      `INSERT INTO admins (name, department_name, department_id, otp, otp_expires)
       VALUES ($1,$2,$3,$4,$5)`,
      [name, department_name, department_id, otp, expires]
    );
    console.log(`📩 OTP for ${name} (${department_id}): ${otp}`);
    res.json({ success: true, otp });
  } catch (err) {
    console.error("Error generating OTP:", err);
    res.json({ success: false, message: "Server error" });
  }
});

app.post("/verify-admin-otp", async (req, res) => {
  const { otpInput } = req.body;
  try {
    const result = await pool.query(
      "SELECT * FROM admins WHERE otp=$1 AND otp_expires > NOW() ORDER BY created_at DESC LIMIT 1",
      [otpInput]
    );
    if (result.rows.length === 0) return res.render("adminLogin", { message: "❌ Invalid or expired OTP" });
    res.redirect("/adminDashboard");
  } catch (err) {
    console.error(err);
    res.render("adminLogin", { message: "Database error" });
  }
});

app.get("/adminDashboard", async (req, res) => {
  try {
    const [complaintsResult, messagesResult] = await Promise.all([
      pool.query("SELECT * FROM code ORDER BY created_at DESC"),
      pool.query("SELECT * FROM contact_messages ORDER BY created_at DESC"),
    ]);
    res.render("adminDashboard", {
      complaints: complaintsResult.rows,
      contactMessages: messagesResult.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Database error");
  }
});

app.get("/map-view", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT case_id, subject, location FROM code WHERE location IS NOT NULL AND location <> ''"
    );
    res.render("map", { complaints: result.rows });
  } catch (err) {
    console.error("Error fetching complaints for map:", err);
    res.status(500).send("Error loading map data");
  }
});

app.post("/mark-resolved/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("UPDATE code SET status='Resolved' WHERE id=$1", [id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});

app.get("/userLogin", (req, res) => res.render("userLogin", { message: null }));

app.post("/userLogin", async (req, res) => {
  const { first_name, last_name, gender, age, email_id, address } = req.body;
  if (!first_name || !last_name || !gender || !age || !email_id || !address) {
    return res.render("userLogin", { message: "All fields are required" });
  }

  try {
    const result = await pool.query(
      "SELECT * FROM userlogin WHERE first_name=$1 AND last_name=$2 LIMIT 1",
      [first_name, last_name]
    );

    if (result.rows.length === 0) {
      const insertResult = await pool.query(
        `INSERT INTO userlogin (first_name, last_name, gender, age, email_id, address)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [first_name, last_name, gender, age, email_id, address]
      );
      return res.render("userDashboard", { user: insertResult.rows[0] });
    }

    res.render("userDashboard", { user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.render("userLogin", { message: "Database error" });
  }
});

app.get("/complain", (req, res) => res.render("complain"));
app.get("/complainform", (req, res) => {
  const category = req.query.category || "Parks & Trees";
  res.render("complainform", { category });
});

app.post("/send-otp", async (req, res) => {
  const { mobile } = req.body;
  if (!mobile || !/^\d{10}$/.test(mobile)) {
    return res.status(400).json({ success: false, message: "Invalid mobile number." });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  console.log(`📱 OTP for ${mobile}: ${otp}`);

  res.json({
    success: true,
    message: "OTP sent successfully.",
    otp: otp,
  });
});

app.post("/submitComplaint", upload.single("media"), async (req, res) => {
  try {
    const { subject, description, location, category, mobile, otp } = req.body;
    const image_path = req.file ? "/uploads/" + req.file.filename : null;

    if (!subject || !description || !location || !category)
      return res.status(400).send("Missing fields");

    const caseId = generateCaseId();

    await pool.query(
      `INSERT INTO code (case_id, subject, description, category, image_path, location, mobile_no)
       VALUES ($1, $2, $3, $4, $5, $6,$7)`,
      [caseId, subject, description, category, image_path, location ,mobile]
    );

    res.json({
      success: true,
      caseId: caseId,
      subject: subject,
      category: category,
      location: location,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error submitting complaint");
  }
});

app.get("/complaint-submitted", (req, res) => {
  const { caseId, subject, category, location, status } = req.query;

  res.render("submit_success", {
    caseId: caseId || "N/A",
    subject: subject || "N/A",
    category: category || "N/A",
    location: location || "N/A",
    status: status || "Submitted"
  });
});

app.get("/trackStatus", (req, res) => {
  res.render("trackStatusForm", { complaint: null, message: null });
});

app.post("/trackStatus", async (req, res) => {
  const { caseId } = req.body;

  if (!caseId) {
    return res.render("trackStatusForm", { complaint: null, message: "⚠️ Please enter a Case ID" });
  }

  try {
    const result = await pool.query("SELECT * FROM code WHERE case_id = $1", [caseId]);

    if (result.rows.length === 0) {
      return res.render("trackStatusForm", { complaint: null, message: "❌ Case ID not found" });
    }

    const complaint = result.rows[0];

    const getStatusColor = (status) => {
      switch (status) {
        case "Submitted": return "#ff9800";
        case "In Review": return "#2196f3";
        case "Resolved": return "#4caf50";
        case "Closed": return "#9e9e9e";
        default: return "#000";
      }
    };

    res.render("trackStatusForm", { complaint, message: null, getStatusColor });
  } catch (err) {
    console.error("Error fetching complaint:", err);
    res.render("trackStatusForm", { complaint: null, message: "⚠️ Server error" });
  }
});

app.get("/fetchDetail", (req, res) => res.render("fetchDetail"));

app.get("/api/admins", async (req, res) => {
  try {
    const result = await pool.query("SELECT id, name, department_name, department_id FROM admins ORDER BY id");
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error("Error fetching admins:", err);
    res.status(500).json({ success: false, message: "Server error while fetching admins" });
  }
});

app.get("/api/users", async (req, res) => {
  try {
    const result = await pool.query("SELECT id, first_name, last_name, gender, age, address, email_id FROM userlogin ORDER BY id");
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ success: false, message: "Server error while fetching users" });
  }
});

app.get("/contactus", (req, res) => res.render("contactus"));

app.post("/contactus", async (req, res) => {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message) {
      // Assuming contactus.ejs can display a message
      return res.status(400).render("contactus", { message: "All fields are required." });
    }

    await pool.query(
      `INSERT INTO contact_messages (name, email, message) VALUES ($1, $2, $3)`,
      [name, email, message]
    );

    // Optionally send a confirmation email if the service is configured
    if (typeof sendConfirmationEmail === "function") {
      await sendConfirmationEmail(email, name);
    }

    res.render("contactus", { message: "✅ Your message has been received. We'll contact you soon!" });
  } catch (err) {
    console.error("Error submitting contact form:", err);
    res.status(500).render("contactus", { message: "❌ Something went wrong. Please try again later." });
  }
});

app.get("/test-email", async (req, res) => {
  const sent = await sendEmail(
    "recipient@example.com",
    "Test Complaint Email",
    "Hello! This is a test email 🚀"
  );

  if (sent) {
    res.send("✅ Email sent successfully!");
  } else {
    res.send("❌ Failed to send email. Check console.");
  }
});
ensureTables().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
});
