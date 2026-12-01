import nodemailer from "nodemailer";

async function testGmail() {
  const host = "smtp.gmail.com";
  const port = 465;
  const user = "suryansh1807@gmail.com";
  const pass = "ylazsmqxqhwcwmgx";

  console.log("Testing SMTP connection with Gmail...");
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: true,
    auth: { user, pass },
  });

  try {
    await transporter.verify();
    console.log("SMTP connection verified successfully!");

    const testRecipient = "suryansh1807@gmail.com";
    const info = await transporter.sendMail({
      from: "Hospital Management System <suryansh1807@gmail.com>",
      to: testRecipient,
      subject: "Test Appointment Booking Confirmation",
      html: "<h1>Appointment Confirmation Test</h1><p>This is a test notification for booked appointment.</p>",
    });

    console.log("Email sent successfully! MessageId:", info.messageId);
  } catch (error) {
    console.error("SMTP Test Failed:", error);
  }
}

testGmail();

