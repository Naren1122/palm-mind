import { envConfig } from "../../config/env_config";
import { resendClient } from "../../config/resend_config";

export async function sendVerificationEmail(
  toEmail: string,
  recipientName: string,
  token: string
): Promise<void> {
  const verifyUrl = `${envConfig.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}`;

  if (!resendClient) {
    console.info(
      `[Email Fallback] Verification email for ${recipientName} <${toEmail}>: ${verifyUrl}`
    );
    return;
  }

  try {
    await resendClient.emails.send({
      from: envConfig.EMAIL_FROM,
      to: toEmail,
      subject: "Verify your PalmPulse email address",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.5; max-width: 520px; margin: 0 auto;">
          <h2>Welcome to PalmPulse, ${recipientName}!</h2>
          <p>Please verify your email address to complete your account setup.</p>
          <p style="margin: 24px 0;">
            <a href="${verifyUrl}" style="background: #111827; color: #ffffff; padding: 10px 18px; border-radius: 6px; text-decoration: none; display: inline-block;">
              Verify Email
            </a>
          </p>
          <p style="color: #6b7280; font-size: 13px;">Or copy this link: ${verifyUrl}</p>
          <p style="color: #6b7280; font-size: 12px;">This link expires in 24 hours.</p>
        </div>
      `,
    });
  } catch (error) {
    console.error(
      `[EmailService] Failed to send verification email to ${toEmail}:`,
      error instanceof Error ? error.message : error
    );
  }
}

export const emailService = {
  sendVerificationEmail,
};
