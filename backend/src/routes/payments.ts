import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { getDatabase, COLLECTIONS } from "../config/database.js";
import { verifyToken, AuthPayload } from "../config/auth.js";

const router = Router();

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

// Get all payments
router.get("/", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { vendorId, status, limit } = req.query;
    const db = await getDatabase();
    const paymentsCollection = db.collection(COLLECTIONS.PAYMENTS);

    const query: Record<string, unknown> = {};
    if (vendorId) {
      query.vendor_id = vendorId;
    }
    if (status) {
      query.status = status;
    }

    let cursor = paymentsCollection.find(query).sort({ payment_date: -1 });

    if (limit) {
      cursor = cursor.limit(parseInt(limit as string));
    }

    const payments = await cursor.toArray();

    // Enrich with vendor and stall details
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);
    const stallsCollection = db.collection(COLLECTIONS.STALLS);

    const vendorIds = [...new Set(payments.map((p) => p.vendor_id))];
    const stallIds = [...new Set(payments.map((p) => p.stall_id))];

    const profiles = await profilesCollection
      .find({ user_id: { $in: vendorIds } })
      .toArray();
    const stalls = await stallsCollection
      .find({ id: { $in: stallIds } })
      .toArray();

    const profileMap = new Map(profiles.map((p) => [p.user_id, p]));
    const stallMap = new Map(stalls.map((s) => [s.id, s]));

    const enrichedPayments = payments.map((payment) => {
      const profile = profileMap.get(payment.vendor_id);
      const stall = stallMap.get(payment.stall_id);

      return {
        ...payment,
        vendorName: profile?.full_name || "Unknown Vendor",
        vendorEmail: profile?.email || null,
        businessName: profile?.business_name || null,
        stallNumber: stall?.stall_number || null,
      };
    });

    res.json({
      success: true,
      data: enrichedPayments,
    });
  } catch (error) {
    console.error("Get payments error:", error);
    res.status(500).json({ success: false, error: "Failed to get payments" });
  }
});

// Get vendor payments
router.get("/vendor/:vendorId", async (req: Request, res: Response) => {
  try {
    const { vendorId } = req.params;
    const db = await getDatabase();
    const paymentsCollection = db.collection(COLLECTIONS.PAYMENTS);

    const payments = await paymentsCollection
      .find({ vendor_id: vendorId })
      .sort({ payment_date: -1 })
      .toArray();

    res.json({
      success: true,
      data: payments,
    });
  } catch (error) {
    console.error("Get vendor payments error:", error);
    res.status(500).json({ success: false, error: "Failed to get payments" });
  }
});

// Create payment
router.post("/", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const {
      vendorId,
      stallId,
      amount,
      paymentMethod,
      periodMonth,
      periodYear,
      paymentDate,
      receiptNumber,
      notes,
      status,
    } = req.body;

    if (
      !vendorId ||
      !stallId ||
      !amount ||
      !paymentMethod ||
      !periodMonth ||
      !periodYear
    ) {
      res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
      return;
    }

    const db = await getDatabase();
    const paymentId = uuidv4();

    const payment = {
      id: paymentId,
      vendor_id: vendorId,
      stall_id: stallId,
      amount,
      status: status || "paid",
      payment_method: paymentMethod,
      payment_date: paymentDate || new Date().toISOString(),
      period_month: periodMonth,
      period_year: periodYear,
      receipt_number: receiptNumber || null,
      receipt_url: null,
      notes: notes || null,
      approved_by: admin.userId,
      approved_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    await db.collection(COLLECTIONS.PAYMENTS).insertOne(payment);

    res.status(201).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    console.error("Create payment error:", error);
    res.status(500).json({ success: false, error: "Failed to create payment" });
  }
});

// Approve payment
router.post("/approve/:paymentId", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { paymentId } = req.params;
    const db = await getDatabase();
    const paymentsCollection = db.collection(COLLECTIONS.PAYMENTS);

    const result = await paymentsCollection.findOneAndUpdate(
      { id: paymentId },
      {
        $set: {
          status: "approved",
          approved_by: admin.userId,
          approved_at: new Date().toISOString(),
        },
      },
      { returnDocument: "after" },
    );

    if (!result) {
      res.status(404).json({ success: false, error: "Payment not found" });
      return;
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Approve payment error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to approve payment" });
  }
});

// Update payment
router.put("/:paymentId", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { paymentId } = req.params;
    const updates = req.body;
    const db = await getDatabase();
    const paymentsCollection = db.collection(COLLECTIONS.PAYMENTS);

    const result = await paymentsCollection.findOneAndUpdate(
      { id: paymentId },
      { $set: updates },
      { returnDocument: "after" },
    );

    if (!result) {
      res.status(404).json({ success: false, error: "Payment not found" });
      return;
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Update payment error:", error);
    res.status(500).json({ success: false, error: "Failed to update payment" });
  }
});

// Delete payment
router.delete("/:paymentId", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { paymentId } = req.params;
    const db = await getDatabase();
    const paymentsCollection = db.collection(COLLECTIONS.PAYMENTS);

    const result = await paymentsCollection.deleteOne({ id: paymentId });

    if (result.deletedCount === 0) {
      res.status(404).json({ success: false, error: "Payment not found" });
      return;
    }

    res.json({
      success: true,
      data: { message: "Payment deleted" },
    });
  } catch (error) {
    console.error("Delete payment error:", error);
    res.status(500).json({ success: false, error: "Failed to delete payment" });
  }
});

export default router;
