import logger from "./logger.js";

/**
 * Send Mobile OTP via SMS Provider
 * Supports generic SMS gateways / Twilio / Fast2SMS / simulated fallback
 *
 * @param {Object} options
 * @param {string} options.mobile - 10-digit mobile number
 * @param {string} options.otp - 6-digit OTP string
 * @returns {Promise<{ success: boolean, messageId?: string, simulated?: boolean }>}
 */
export const sendMobileOTP = async ({ mobile, otp }) => {
  const cleanMobile = String(mobile).replace(/\D/g, "").slice(-10);
  const message = `Your Hospital Management System mobile verification code is: ${otp}. This code expires in 10 minutes.`;

  const provider = process.env.SMS_PROVIDER?.toUpperCase();

  // If specific provider is configured (e.g. FAST2SMS, TWILIO, MSG91)
  if (provider && provider !== "NONE" && provider !== "LOG") {
    try {
      if (provider === "FAST2SMS" && process.env.FAST2SMS_API_KEY) {
        const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
          method: "POST",
          headers: {
            authorization: process.env.FAST2SMS_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            route: "otp",
            variables_values: otp,
            numbers: cleanMobile,
          }),
        });
        const data = await response.json();
        if (data.return) {
          logger.info(`[SMS Service] Fast2SMS dispatched successfully to ${cleanMobile}`);
          return { success: true, messageId: data.request_id };
        }
        logger.warn(`[SMS Service] Fast2SMS dispatch returned: ${JSON.stringify(data)}`);
      } else if (provider === "TWILIO" && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
        const auth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
        const body = new URLSearchParams({
          To: cleanMobile.startsWith("+") ? cleanMobile : `+91${cleanMobile}`,
          From: process.env.TWILIO_PHONE_NUMBER || process.env.SMS_SENDER_ID || "HMS",
          Body: message,
        });

        const response = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,
          {
            method: "POST",
            headers: {
              Authorization: `Basic ${auth}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: body.toString(),
          }
        );
        const data = await response.json();
        if (data.sid) {
          logger.info(`[SMS Service] Twilio dispatched successfully to ${cleanMobile} (SID: ${data.sid})`);
          return { success: true, messageId: data.sid };
        }
        logger.warn(`[SMS Service] Twilio dispatch returned: ${JSON.stringify(data)}`);
      }
    } catch (err) {
      logger.error(`[SMS Service] Provider error (${provider}): ${err.message}`);
    }
  }

  // Development & Simulated Delivery
  logger.info(`[SMS Service] [DEV / LOCAL] Dispatched SMS to +91 ${cleanMobile}: "${message}"`);
  return {
    success: true,
    simulated: true,
    recipient: `+91 ${cleanMobile}`,
  };
};

export default {
  sendMobileOTP,
};
