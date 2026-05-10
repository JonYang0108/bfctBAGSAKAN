import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { getDatabase, COLLECTIONS } from "../config/database.js";
import { verifyToken, AuthPayload, hashPassword } from "../config/auth.js";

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

// Get active vendors (with role filter)
router.get("/active", async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);

    // Get user_ids with vendor role
    const vendorRoles = await userRolesCollection
      .find({ role: "vendor" })
      .project({ user_id: 1 })
      .toArray();

    const vendorUserIds = vendorRoles.map((r) => r.user_id);

    if (vendorUserIds.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }

    // Get profiles for those user_ids with active/approved status
    const profiles = await profilesCollection
      .find({
        user_id: { $in: vendorUserIds },
        account_status: { $in: ["active", "approved"] },
      })
      .sort({ full_name: 1 })
      .toArray();

    res.json({
      success: true,
      data: profiles,
    });
  } catch (error) {
    console.error("Get active vendors error:", error);
    res.status(500).json({ success: false, error: "Failed to get vendors" });
  }
});

// Get all vendor profiles
router.get("/", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { status } = req.query;
    const db = await getDatabase();
    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);

    // Get user_ids with vendor role
    const vendorRoles = await userRolesCollection
      .find({ role: "vendor" })
      .project({ user_id: 1 })
      .toArray();

    const vendorUserIds = vendorRoles.map((r) => r.user_id);

    if (vendorUserIds.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }

    // Build query
    const query: Record<string, unknown> = { user_id: { $in: vendorUserIds } };
    if (status) {
      query.account_status = { $in: (status as string).split(",") };
    }

    const profiles = await profilesCollection
      .find(query)
      .sort({ full_name: 1 })
      .toArray();

    res.json({
      success: true,
      data: profiles,
    });
  } catch (error) {
    console.error("Get vendors error:", error);
    res.status(500).json({ success: false, error: "Failed to get vendors" });
  }
});

// Get vendor by ID
router.get("/:userId", async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const db = await getDatabase();
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);
    const profile = await profilesCollection.findOne({ user_id: userId });

    if (!profile) {
      res.status(404).json({ success: false, error: "Vendor not found" });
      return;
    }

    res.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    console.error("Get vendor error:", error);
    res.status(500).json({ success: false, error: "Failed to get vendor" });
  }
});

// Approve vendor request (creates user with vendor role)
router.post("/approve/:requestId", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { requestId } = req.params;
    const db = await getDatabase();
    const vendorRequestsCollection = db.collection(COLLECTIONS.VENDOR_REQUESTS);
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);
    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);

    // Find the request
    const request = await vendorRequestsCollection.findOne({ id: requestId });
    if (!request) {
      res.status(404).json({ success: false, error: "Request not found" });
      return;
    }

    // Update vendor request status
    await vendorRequestsCollection.updateOne(
      { id: requestId },
      {
        $set: {
          status: "approved",
          updated_at: new Date().toISOString(),
        },
      },
    );

    // Update profile status
    await profilesCollection.updateOne(
      { user_id: request.user_id },
      {
        $set: {
          account_status: "active",
          updated_at: new Date().toISOString(),
        },
      },
    );

    // Create vendor role
    await userRolesCollection.insertOne({
      id: uuidv4(),
      user_id: request.user_id,
      role: "vendor",
    });

    // Create notification
    await db.collection(COLLECTIONS.NOTIFICATIONS).insertOne({
      id: uuidv4(),
      user_id: request.user_id,
      title: "Account Approved",
      message:
        "Your vendor account has been approved. You can now login and manage your stall.",
      type: "system",
      is_read: false,
      related_entity_id: null,
      created_at: new Date().toISOString(),
    });

    res.json({
      success: true,
      data: { message: "Vendor request approved" },
    });
  } catch (error) {
    console.error("Approve vendor error:", error);
    res.status(500).json({ success: false, error: "Failed to approve vendor" });
  }
});

// Decline vendor request
router.post("/decline/:requestId", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { requestId } = req.params;
    const { declineReason } = req.body;
    const db = await getDatabase();
    const vendorRequestsCollection = db.collection(COLLECTIONS.VENDOR_REQUESTS);
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);

    // Find the request
    const request = await vendorRequestsCollection.findOne({ id: requestId });
    if (!request) {
      res.status(404).json({ success: false, error: "Request not found" });
      return;
    }

    // Update vendor request status
    await vendorRequestsCollection.updateOne(
      { id: requestId },
      {
        $set: {
          status: "declined",
          decline_reason: declineReason || "Your application was declined.",
          updated_at: new Date().toISOString(),
        },
      },
    );

    // Update profile status
    await profilesCollection.updateOne(
      { user_id: request.user_id },
      {
        $set: {
          account_status: "declined",
          decline_reason: declineReason || "Your application was declined.",
          updated_at: new Date().toISOString(),
        },
      },
    );

    // Create notification
    await db.collection(COLLECTIONS.NOTIFICATIONS).insertOne({
      id: uuidv4(),
      user_id: request.user_id,
      title: "Account Declined",
      message: declineReason || "Your vendor account application was declined.",
      type: "system",
      is_read: false,
      related_entity_id: null,
      created_at: new Date().toISOString(),
    });

    res.json({
      success: true,
      data: { message: "Vendor request declined" },
    });
  } catch (error) {
    console.error("Decline vendor error:", error);
    res.status(500).json({ success: false, error: "Failed to decline vendor" });
  }
});

// Create vendor directly (admin function - bypasses email confirmation rate limits)
router.post("/create", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { email, password, fullName, phone, businessName, address } =
      req.body;

    if (!email || !password || !fullName) {
      res.status(400).json({
        success: false,
        error: "Email, password, and full name are required",
      });
      return;
    }

    const db = await getDatabase();
    const userAuthCollection = db.collection("user_auth");
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);
    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);

    // Check if email already exists
    const existingProfile = await profilesCollection.findOne({ email });
    if (existingProfile) {
      res.status(400).json({
        success: false,
        error: "Email already registered",
      });
      return;
    }

    const userId = uuidv4();
    const hashedPassword = await hashPassword(password);

    // Create user auth
    await userAuthCollection.insertOne({
      user_id: userId,
      email,
      password: hashedPassword,
      created_at: new Date().toISOString(),
    });

    // Create profile
    await profilesCollection.insertOne({
      id: uuidv4(),
      user_id: userId,
      email,
      full_name: fullName,
      phone: phone || null,
      business_name: businessName || null,
      address: address || null,
      avatar_url: null,
      birthdate: null,
      contact_number: null,
      account_status: "active",
      decline_reason: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // Create vendor role
    await userRolesCollection.insertOne({
      id: uuidv4(),
      user_id: userId,
      role: "vendor",
    });

    res.status(201).json({
      success: true,
      data: { userId },
    });
  } catch (error) {
    console.error("Create vendor error:", error);
    res.status(500).json({ success: false, error: "Failed to create vendor" });
  }
});

export default router;
