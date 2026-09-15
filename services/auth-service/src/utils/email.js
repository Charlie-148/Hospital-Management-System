import nodemailer from "nodemailer";
import { Resend } from "resend";

let cachedTransporter = null;

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  if (host && user && pass) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
    });
    return cachedTransporter;
  }

  // Also support standard service shorthand like service: 'gmail'
  if (process.env.SMTP_SERVICE === "gmail" && user && pass) {
    cachedTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user,
        pass,
      },
    });
    return cachedTransporter;
  }

  return null;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const from =
    process.env.RESEND_FROM_EMAIL ||
    process.env.EMAIL_FROM ||
    process.env.MAIL_FROM ||
    "onboarding@resend.dev";
  const transporter = getTransporter();

  // 1. If SMTP Transporter is configured (e.g. Gmail / SendGrid / Custom SMTP)
  if (transporter) {
    try {
      const info = await transporter.sendMail({
        from,
        to,
        subject,
        text,
        html,
      });
      return { success: true, provider: "smtp", messageId: info.messageId };
    } catch (error) {
      console.error("[Email Service] SMTP dispatch error:", error.message);
      throw error;
    }
  }

  // 2. If Resend API Key is configured
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey && resendApiKey !== "your-resend-api-key") {
    try {
      const resend = new Resend(resendApiKey);
      const response = await resend.emails.send({
        from,
        to,
        subject,
        html,
        text: text || subject,
      });

      if (response?.error) {
        console.error("[Resend API Error]:", response.error);
        const err = new Error(
          response.error.message || "Failed to send email via Resend"
        );
        err.statusCode = response.error.statusCode || 502;
        err.data = response.error;
        throw err;
      }

      return { success: true, provider: "resend", id: response?.data?.id };
    } catch (error) {
      if (error.statusCode) {
        throw error;
      }
      console.error("[Email Service] Resend API dispatch error:", error.message);
      const err = new Error(error.message || "Failed to send email via Resend");
      err.statusCode = 502;
      throw err;
    }
  }

  // 3. Fallback when credentials are not yet configured in local test
  console.warn(`[Email Service] No active SMTP/Resend credentials configured. Verification email simulated to: ${to}`);
  return { success: true, simulated: true };
};

export const sendVerificationEmail = async ({ to, firstName, otp }) => {
  const subject = "Verify your HMS account";
  const displayName = firstName ? firstName.trim() : "User";

  const text = `Verify your HMS account\n\nHello ${displayName},\n\nYour Hospital Management System verification code is:\n\n${otp}\n\nThis code will expire in 10 minutes.\n\nIf you did not create this account, you can safely ignore this email.\n\nHospital Management System`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;">
      <h2 style="color: #0f172a; margin-top: 0;">Verify your HMS account</h2>
      <p style="color: #475569; font-size: 15px; line-height: 1.5;">Hello <strong>${displayName}</strong>,</p>
      <p style="color: #475569; font-size: 15px; line-height: 1.5;">Your Hospital Management System verification code is:</p>
      
      <div style="margin: 24px 0; padding: 18px; background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; text-align: center;">
        <span style="font-family: 'Courier New', Courier, monospace; font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #0284c7;">
          ${otp}
        </span>
      </div>

      <p style="color: #64748b; font-size: 14px; line-height: 1.5;">This code will expire in <strong>10 minutes</strong>.</p>
      <p style="color: #64748b; font-size: 13px; line-height: 1.5;">If you did not create this account, you can safely ignore this email.</p>
      
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
      <p style="color: #94a3b8; font-size: 12px; margin: 0;">Hospital Management System</p>
    </div>
  `;

  return sendEmail({ to, subject, html, text });
};