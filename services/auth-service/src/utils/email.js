import { Resend } from "resend";
import { resend } from "../config/resend.js";

export const sendEmail = async ({ to, subject, html }) => {
  const resend = new Resend(process.env.RESEND_API_KEY);

  try {
    const response = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
    });

    return response;
  } catch (error) {
    console.error("Email Error:", error);
    throw error;
  }
};