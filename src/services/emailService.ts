import { Resend } from "resend";

// Initialize Resend only if API key is provided and non-empty
const apiKey = import.meta.env.VITE_RESEND_API_KEY;
const resend = apiKey ? new Resend(apiKey) : null;

// Email sender address
const EMAIL_FROM =
  import.meta.env.VITE_EMAIL_FROM ||
  "BFCT Bagsakan Hub <onboarding@resend.dev>";

/**
 * Send an email using Resend API
 *
 * @param to - Recipient email address
 * @param subject - Email subject line
 * @param html - HTML content of the email
 */
export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ success: boolean; error?: string }> {
  // Check if Resend is configured
  if (!resend) {
    console.warn("Resend API key not configured - email skipped");
    return { success: false, error: "Email service not configured" };
  }

  try {
    const result = await resend.emails.send({
      from: EMAIL_FROM,
      to,
      subject,
      html,
    });

    if (result.error) {
      console.error("Resend error:", result.error);
      return { success: false, error: result.error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Email send error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to send email",
    };
  }
}

/**
 * Send a welcome email to a new vendor
 */
export async function sendWelcomeEmail({
  to,
  fullName,
}: {
  to: string;
  fullName: string;
}) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; color: #1f2937;">
      <div style="padding: 24px; border-radius: 16px; border: 1px solid #e5e7eb; background: #ffffff;">
        <h1 style="margin: 0 0 16px; font-size: 24px; color: #111827;">Welcome to BFCT Bagsakan Hub!</h1>
        <p style="margin: 0 0 16px; font-size: 15px;">Hello ${fullName},</p>
        <p style="margin: 0 0 24px; line-height: 1.6;">
          Your vendor account has been approved. You can now login to the Bagsakan Hub dashboard to manage your stall and make payments.
        </p>
        <p style="margin: 0; color: #6b7280; font-size: 13px;">
          If you have any questions, please contact the admin office.
        </p>
      </div>
    </div>
  `;

  return sendEmail({
    to,
    subject: "Welcome to BFCT Bagsakan Hub!",
    html,
  });
}

/**
 * Send a payment confirmation email
 */
export async function sendPaymentConfirmationEmail({
  to,
  fullName,
  amount,
  period,
}: {
  to: string;
  fullName: string;
  amount: number;
  period: string;
}) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; color: #1f2937;">
      <div style="padding: 24px; border-radius: 16px; border: 1px solid #e5e7eb; background: #ffffff;">
        <h1 style="margin: 0 0 16px; font-size: 24px; color: #111827;">Payment Received</h1>
        <p style="margin: 0 0 16px; font-size: 15px;">Hello ${fullName},</p>
        <p style="margin: 0 0 24px; line-height: 1.6;">
          We have received your payment of <strong>₱${amount.toLocaleString()}</strong> for the period of <strong>${period}</strong>.
        </p>
        <p style="margin: 0; color: #6b7280; font-size: 13px;">
          Thank you for your continued partnership with BFCT Bagsakan Hub.
        </p>
      </div>
    </div>
  `;

  return sendEmail({
    to,
    subject: `Payment Received - ${period}`,
    html,
  });
}

/**
 * Send a payment due reminder email
 */
export async function sendPaymentDueReminderEmail({
  to,
  fullName,
  dueDate,
}: {
  to: string;
  fullName: string;
  dueDate: string;
}) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; color: #1f2937;">
      <div style="padding: 24px; border-radius: 16px; border: 1px solid #e5e7eb; background: #ffffff;">
        <h1 style="margin: 0 0 16px; font-size: 24px; color: #111827;">Payment Due Reminder</h1>
        <p style="margin: 0 0 16px; font-size: 15px;">Hello ${fullName},</p>
        <p style="margin: 0 0 24px; line-height: 1.6;">
          This is a friendly reminder that your stall payment is due on <strong>${dueDate}</strong>.
          Please ensure your payment is made on or before the due date to avoid any penalties.
        </p>
        <p style="margin: 0; color: #6b7280; font-size: 13px;">
          If you have any questions, please contact the admin office.
        </p>
      </div>
    </div>
  `;

  return sendEmail({
    to,
    subject: "Payment Due Reminder - BFCT Bagsakan Hub",
    html,
  });
}
