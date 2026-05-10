import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { getDatabase, COLLECTIONS } from "../config/database.js";
import { verifyToken, AuthPayload } from "../config/auth.js";
import { Resend } from "resend";
import dotenv from "dotenv";

dotenv.config();

const router = Router();
// Only create Resend client if API key is provided and non-empty
const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;
const EMAIL_FROM =
  process.env.EMAIL_FROM || " BFCT Bagsakan Hub <noreply@yourdomain.com>";
type EmailSendResult = { error?: string | { message?: string } | null };

// Middleware to verify admin role
async function verifyAdmin(req: Request): Promise<AuthPayload | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return null;
  }

  const token = authHeader.replace("Bearer ", "");
  try {
    const payload = verifyToken(token);
    const db = await getDatabase();
    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);
    const adminRole = await userRolesCollection.findOne({
      user_id: payload.userId,
      role: "admin",
    });

    if (!adminRole) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

// Helper to get active vendors
async function getActiveVendors(
  db: Awaited<ReturnType<typeof getDatabase>>,
  vendorIds?: string[],
): Promise<VendorProfile[]> {
  const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);

  const profilesCollection = db.collection(COLLECTIONS.PROFILES);

  const vendorRoles = await userRolesCollection
    .find({ role: "vendor" })
    .project({ user_id: 1 })
    .toArray();

  const vendorUserIds = vendorRoles.map((r) => String(r.user_id));

  if (vendorUserIds.length === 0) {
    return [];
  }

  const query: {
    user_id: { $in: string[] };
    account_status: { $in: string[] };
  } = {
    user_id: { $in: vendorUserIds },
    account_status: {
      $in: ["active", "approved"],
    },
  };

  if (vendorIds && vendorIds.length > 0) {
    query.user_id = { $in: vendorIds };
  }

  return (await profilesCollection
    .find(query)
    .sort({ full_name: 1 })
    .toArray()) as VendorProfile[];
}

// Helper to escape HTML
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Helper to build email HTML
function buildEmailHtml(
  title: string,
  message: string,
  recipientName: string,
): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; color: #1f2937;">
      <div style="padding: 24px; border-radius: 16px; border: 1px solid #e5e7eb; background: #ffffff;">
        <p style="margin: 0 0 16px; color: #6b7280; font-size: 14px;">BFCT Bagsakan Hub</p>
        <h1 style="margin: 0 0 16px; font-size: 24px; color: #111827;">${escapeHtml(title)}</h1>
        <p style="margin: 0 0 16px; font-size: 15px;">Hello ${escapeHtml(recipientName)},</p>
        <p style="margin: 0 0 24px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</p>
        <p style="margin: 0; color: #6b7280; font-size: 13px;">This message was sent from the Bagsakan Hub admin dashboard.</p>
      </div>
    </div>
  `;
}

// FIX: Typed interface for a vendor document row returned from MongoDB.
// Using 'unknown' on MongoDB results caused TS2345 errors when passing
// vendor.full_name / vendor.email to functions expecting 'string'.
interface VendorProfile {
  user_id: string;
  full_name: string;
  email: string;
  [key: string]: unknown;
}

// FIX: Typed interface for a payment document row.
// payment.period_year / period_month / vendor_id were 'unknown', causing
// TS18046 / TS2769 / TS2345 errors.
interface PaymentRecord {
  period_year: number;
  period_month: number;
  vendor_id: string;
  status: string;
  [key: string]: unknown;
}

// Send manual notification
router.post("/send", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { recipientScope, vendorIds, title, message, type } = req.body;

    if (!title || !message) {
      res.status(400).json({
        success: false,
        error: "Title and message are required",
      });
      return;
    }

    const db = await getDatabase();
    const notificationType = type || "system";

    // Get recipients
    const recipients =
      recipientScope === "all"
        ? await getActiveVendors(db)
        : vendorIds
          ? await getActiveVendors(db, vendorIds)
          : [];

    if (recipients.length === 0) {
      res.json({
        success: true,
        data: {
          success: true,
          deliveredNotifications: 0,
          deliveredEmails: 0,
          errors: ["No matching vendor recipients were found."],
          warnings: [],
        },
      });
      return;
    }

    // Create in-app notifications
    await db.collection(COLLECTIONS.NOTIFICATIONS).insertMany(
      recipients.map((vendor) => ({
        id: uuidv4(),
        user_id: vendor.user_id,
        title,
        message,
        type: notificationType,
        is_read: false,
        related_entity_id: null,
        created_at: new Date().toISOString(),
      })),
    );

    // Send emails
    let deliveredEmails = 0;
    const errors: string[] = [];

    if (resend) {
      // FIX: error must be string | null (never undefined) to satisfy EmailResult type.
      // The catch branch now always returns a string, and the try branch normalises
      // result.error (which may be an object or undefined) to string | null.
      type EmailResult = { success: boolean; error: string | null };
      const emailResults: EmailResult[] = await Promise.all(
        // FIX: Cast vendor to VendorProfile so .full_name and .email are typed strings
        (recipients as VendorProfile[]).map(async (vendor) => {
          try {
            const result = (await resend.emails.send({
              from: EMAIL_FROM,
              html: buildEmailHtml(title, message, vendor.full_name),
              subject: title,
              text: `${title}\n\nHello ${vendor.full_name},\n\n${message}`,
              to: [vendor.email],
            })) as EmailSendResult;

            // Normalise error: object → string, undefined → null
            const errorMessage: string | null = result.error
              ? typeof result.error === "string"
                ? result.error
                : (result.error.message ?? null)
              : null;
            return { success: !result.error, error: errorMessage };
          } catch (error) {
            return {
              success: false,
              error:
                error instanceof Error ? error.message : "Email send failed",
            };
          }
        }),
      );

      // Count successful emails and collect errors
      let successCount = 0;
      for (let i = 0; i < emailResults.length; i++) {
        const result = emailResults[i];
        if (result.success) {
          successCount++;
        } else if (result.error !== null) {
          errors.push(result.error);
        }
      }
      deliveredEmails = successCount;
    } else {
      errors.push("RESEND_API_KEY not configured - emails skipped");
    }

    res.json({
      success: true,
      data: {
        success: errors.length === 0,
        deliveredNotifications: recipients.length,
        deliveredEmails,
        errors,
        warnings: process.env.RESEND_API_KEY
          ? []
          : ["Email delivery skipped - RESEND_API_KEY not configured"],
      },
    });
  } catch (error) {
    console.error("Send notification error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to send notification" });
  }
});

// Run automation (rent reminders, due dates, warnings)
router.post("/automation", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { automationType } = req.body;

    if (!automationType) {
      res.status(400).json({
        success: false,
        error: "Automation type is required",
      });
      return;
    }

    const db = await getDatabase();

    // Get vendors based on automation type
    let message = "";
    let title = "";
    let notificationType = "";
    let recipients: Awaited<ReturnType<typeof getActiveVendors>> = [];

    if (automationType === "rent_reminders") {
      title = "Monthly Rent Reminder";
      message =
        "This is your monthly rent reminder. Please prepare your stall payment before the next due date.";
      notificationType = "payment_due";
      recipients = await getActiveVendors(db);
    } else {
      // Get payments with pending/overdue status
      const paymentsCollection = db.collection(COLLECTIONS.PAYMENTS);
      const payments = (await paymentsCollection
        .find({
          status: { $in: ["pending", "overdue"] },
        })
        .toArray()) as PaymentRecord[];

      const today = new Date();
      const todayUtc = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate(),
        ),
      );
      const matchingVendorIds = new Set<string>();

      // FIX: Cast each payment to PaymentRecord so period_year, period_month,
      // and vendor_id are typed — resolves TS18046, TS2769, and TS2345 errors.
      for (const rawPayment of payments) {
        const payment = rawPayment as PaymentRecord;
        const dueDate = new Date(
          Date.UTC(
            Number(payment.period_year),
            Number(payment.period_month) - 1,
            5,
          ),
        );
        const daysUntilDue = Math.floor(
          (dueDate.getTime() - todayUtc.getTime()) / (1000 * 60 * 60 * 24),
        );

        if (
          automationType === "due_dates" &&
          daysUntilDue >= 0 &&
          daysUntilDue <= 3
        ) {
          matchingVendorIds.add(String(payment.vendor_id));
        }

        if (
          automationType === "warnings" &&
          (payment.status === "overdue" || daysUntilDue < 0)
        ) {
          matchingVendorIds.add(String(payment.vendor_id));
        }
      }

      recipients = await getActiveVendors(db, Array.from(matchingVendorIds));

      if (automationType === "warnings") {
        title = "Overdue Payment Warning";
        message =
          "Your account has an overdue payment. Please settle the balance immediately or contact the office for assistance.";
        notificationType = "warning";
      } else {
        title = "Payment Due Soon";
        message =
          "Your payment due date is approaching. Please settle your stall balance on or before the deadline.";
        notificationType = "payment_due";
      }
    }

    if (recipients.length === 0) {
      res.json({
        success: true,
        data: {
          success: true,
          deliveredNotifications: 0,
          deliveredEmails: 0,
          errors: [],
          warnings: ["No matching vendor recipients were found."],
        },
      });
      return;
    }

    // Create in-app notifications
    await db.collection(COLLECTIONS.NOTIFICATIONS).insertMany(
      recipients.map((vendor) => ({
        id: uuidv4(),
        user_id: vendor.user_id,
        title,
        message,
        type: notificationType,
        is_read: false,
        related_entity_id: null,
        created_at: new Date().toISOString(),
      })),
    );

    // Send emails
    let deliveredEmails = 0;
    const errors: string[] = [];

    if (resend) {
      // FIX: Same EmailResult normalisation as in /send route above
      type EmailResult = { success: boolean; error: string | null };
      const emailResults: EmailResult[] = await Promise.all(
        // FIX: Cast vendor to VendorProfile so .full_name and .email are typed strings
        (recipients as VendorProfile[]).map(async (vendor) => {
          try {
            const result = (await resend.emails.send({
              from: EMAIL_FROM,
              html: buildEmailHtml(title, message, vendor.full_name),
              subject: title,
              text: `${title}\n\nHello ${vendor.full_name},\n\n${message}`,
              to: [vendor.email],
            })) as EmailSendResult;

            // Normalise error: object → string, undefined → null
            const errorMessage: string | null = result.error
              ? typeof result.error === "string"
                ? result.error
                : (result.error.message ?? null)
              : null;
            return { success: !result.error, error: errorMessage };
          } catch (error) {
            return {
              success: false,
              error:
                error instanceof Error ? error.message : "Email send failed",
            };
          }
        }),
      );

      // Count successful emails and collect errors
      let successCount = 0;
      for (let i = 0; i < emailResults.length; i++) {
        const result = emailResults[i];
        if (result.success) {
          successCount++;
        } else if (result.error !== null) {
          errors.push(result.error);
        }
      }
      deliveredEmails = successCount;
    } else {
      errors.push("RESEND_API_KEY not configured - emails skipped");
    }

    res.json({
      success: true,
      data: {
        success: errors.length === 0,
        automationType,
        deliveredNotifications: recipients.length,
        deliveredEmails,
        errors,
        warnings: process.env.RESEND_API_KEY
          ? []
          : ["Email delivery skipped - RESEND_API_KEY not configured"],
      },
    });
  } catch (error) {
    console.error("Run automation error:", error);
    res.status(500).json({ success: false, error: "Failed to run automation" });
  }
});

export default router;
