import nodemailer from "nodemailer";
import { Resend } from "resend";
import env from "../config/env.js";

let cachedTransporter = null;

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  const host = env.SMTP_HOST || process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(env.SMTP_PORT || process.env.SMTP_PORT) || 465;
  const user = env.SMTP_USER || process.env.SMTP_USER;
  const pass = env.SMTP_PASSWORD || process.env.SMTP_PASSWORD;
  const secure =
    env.SMTP_SECURE === "true" ||
    process.env.SMTP_SECURE === "true" ||
    port === 465;

  if (user && pass) {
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

  return null;
};

export const sendEmail = async ({ to, subject, html, text, otp }) => {
  const recipient = (to || "").trim().toLowerCase();

  // Strict policy: Never send OTPs or verification codes to host email suryansh1807@gmail.com
  if (recipient === "suryansh1807@gmail.com") {
    console.warn(`[Email Service] Blocked OTP/Verification dispatch to host address: ${recipient}. Must only be sent to user's personal email.`);
    return { success: false, blocked: true, message: "Blocked dispatch to host address" };
  }

  const smtpUser = env.SMTP_USER || process.env.SMTP_USER;
  const from =
    env.MAIL_FROM ||
    process.env.MAIL_FROM ||
    (smtpUser ? `Hospital Management System <${smtpUser}>` : "onboarding@resend.dev");

  const transporter = getTransporter();

  // 1. Primary: SMTP Transporter (e.g. Gmail App Password) - sends to ANY user-provided email
  if (transporter) {
    try {
      console.log(`[Email Service] Dispatching email to: ${recipient} via SMTP...`);
      const info = await transporter.sendMail({
        from,
        to: recipient,
        subject,
        text,
        html,
      });

      console.log(
        `[Email Service] Email delivered to ${recipient} successfully | MessageId: ${info.messageId}`
      );

      if (process.env.NODE_ENV !== "production") {
        console.info(
          `\n============================================================\n` +
          `📬 [Email Service] [OTP DISPATCHED]\n` +
          `   Recipient: ${recipient}\n` +
          `   Subject:   ${subject}\n` +
          (otp ? `   🔑 OTP:     ${otp}\n` : "") +
          `============================================================\n`
        );
      }

      return { success: true, provider: "smtp", messageId: info.messageId };
    } catch (error) {
      console.warn(`[Email Service] SMTP dispatch error to ${recipient}:`, error.message);
    }
  }

  // 2. Secondary: Resend API Key (Fallback)
  const resendApiKey = env.RESEND_API_KEY || process.env.RESEND_API_KEY;
  if (resendApiKey && resendApiKey !== "your-resend-api-key") {
    try {
      const resend = new Resend(resendApiKey);
      const response = await resend.emails.send({
        from: env.RESEND_FROM_EMAIL || "onboarding@resend.dev",
        to: recipient,
        subject,
        html,
        text: text || subject,
      });

      if (!response?.error) {
        console.log(`[Email Service] Delivered via Resend to ${recipient}`);
        return { success: true, provider: "resend", id: response?.data?.id };
      }
      console.warn("[Email Service] Resend API error:", response.error.message || response.error);
    } catch (error) {
      console.warn("[Email Service] Resend API dispatch error:", error.message);
    }
  }

  // 3. Fallback in development mode
  if (process.env.NODE_ENV !== "production") {
    console.info(
      `\n============================================================\n` +
      `📬 [Email Service] [DEV SIMULATED DELIVERY]\n` +
      `   Recipient: ${recipient}\n` +
      `   Subject:   ${subject}\n` +
      (otp ? `   🔑 OTP:     ${otp}\n` : `   Message:   ${text || "HTML content"}\n`) +
      `============================================================\n`
    );
    return { success: true, simulated: true };
  }

  throw new Error("Unable to send email: All email providers failed");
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

  return sendEmail({ to, subject, html, text, otp });
};
