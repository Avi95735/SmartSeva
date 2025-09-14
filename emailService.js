const nodemailer = require("nodemailer");

// ✅ Replace with your Gmail and App Password
const GMAIL_USER = "yourgmail@gmail.com";       // your Gmail address
const GMAIL_PASS = "abcd efgh ijkl mnop";       // 16-char App Password (not normal Gmail password)

// Create transporter using Gmail SMTP
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_PASS,
  },
});

// ✅ Function to send email
async function sendEmail(toEmail, subject, message) {
  try {
    const mailOptions = {
      from: `"Complaint Portal" <${GMAIL_USER}>`,  // must match Gmail user
      to: toEmail,                                // recipient email
      subject: subject,                           // subject line
      html: `<p>${message}</p>`,                  // email body (HTML)
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent:", info.response);
    return true;
  } catch (err) {
    console.error("❌ Error sending email:", err);
    return false;
  }
}

// ✅ Export both transporter & sendEmail
module.exports = { sendEmail, transporter };
