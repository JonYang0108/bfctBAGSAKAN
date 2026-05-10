import { Router, Request, Response } from "express";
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

// Get all vendor requests
router.get("/", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { status } = req.query;
    const db = await getDatabase();
    const vendorRequestsCollection = db.collection(COLLECTIONS.VENDOR_REQUESTS);

    let query = {};
    if (status) {
      query = { status };
    }

    const requests = await vendorRequestsCollection
      .find(query)
      .sort({ created_at: -1 })
      .toArray();

    res.json({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error("Get vendor requests error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to get vendor requests" });
  }
});

// Get vendor request by ID
router.get("/:requestId", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { requestId } = req.params;
    const db = await getDatabase();
    const vendorRequestsCollection = db.collection(COLLECTIONS.VENDOR_REQUESTS);

    const request = await vendorRequestsCollection.findOne({ id: requestId });

    if (!request) {
      res.status(404).json({ success: false, error: "Request not found" });
      return;
    }

    res.json({
      success: true,
      data: request,
    });
  } catch (error) {
    console.error("Get vendor request error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to get vendor request" });
  }
});

export default router;
