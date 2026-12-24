import { Resend } from "resend";
import { envConfig } from "./env_config";

export const resendClient = envConfig.RESEND_API_KEY
  ? new Resend(envConfig.RESEND_API_KEY)
  : null;

if (!resendClient) {
  console.info("[Resend] RESEND_API_KEY not set — emails will be logged to console");
}
