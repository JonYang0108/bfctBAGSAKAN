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

// Get all stalls
router.get("/", async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();
    const stallsCollection = db.collection(COLLECTIONS.STALLS);

    const stalls = await stallsCollection
      .find({})
      .sort({ stall_number: 1 })
      .toArray();

    res.json({
      success: true,
      data: stalls,
    });
  } catch (error) {
    console.error("Get stalls error:", error);
    res.status(500).json({ success: false, error: "Failed to get stalls" });
  }
});

// Get stall by ID
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();
    const stallsCollection = db.collection(COLLECTIONS.STALLS);

    const stall = await stallsCollection.findOne({ id });

    if (!stall) {
      res.status(404).json({ success: false, error: "Stall not found" });
      return;
    }

    res.json({
      success: true,
      data: stall,
    });
  } catch (error) {
    console.error("Get stall error:", error);
    res.status(500).json({ success: false, error: "Failed to get stall" });
  }
});

// Create stall
router.post("/", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { stallNumber, size, location, monthlyRent, notes } = req.body;

    if (!stallNumber || !monthlyRent) {
      res.status(400).json({
        success: false,
        error: "Stall number and monthly rent are required",
      });
      return;
    }

    const db = await getDatabase();
    const stallsCollection = db.collection(COLLECTIONS.STALLS);

    // Check if stall number already exists
    const existing = await stallsCollection.findOne({
      stall_number: stallNumber,
    });
    if (existing) {
      res.status(400).json({
        success: false,
        error: "Stall number already exists",
      });
      return;
    }

    const stall = {
      id: uuidv4(),
      stall_number: stallNumber,
      size: size || null,
      location: location || null,
      monthly_rent: monthlyRent,
      status: "available",
      vendor_id: null,
      notes: notes || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await stallsCollection.insertOne(stall);

    res.status(201).json({
      success: true,
      data: stall,
    });
  } catch (error) {
    console.error("Create stall error:", error);
    res.status(500).json({ success: false, error: "Failed to create stall" });
  }
});

// Update stall
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { id } = req.params;
    const updates = req.body;
    const db = await getDatabase();
    const stallsCollection = db.collection(COLLECTIONS.STALLS);

    const result = await stallsCollection.findOneAndUpdate(
      { id },
      {
        $set: {
          ...updates,
          updated_at: new Date().toISOString(),
        },
      },
      { returnDocument: "after" },
    );

    if (!result) {
      res.status(404).json({ success: false, error: "Stall not found" });
      return;
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Update stall error:", error);
    res.status(500).json({ success: false, error: "Failed to update stall" });
  }
});

// Delete stall
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { id } = req.params;
    const db = await getDatabase();
    const stallsCollection = db.collection(COLLECTIONS.STALLS);

    const result = await stallsCollection.deleteOne({ id });

    if (result.deletedCount === 0) {
      res.status(404).json({ success: false, error: "Stall not found" });
      return;
    }

    res.json({
      success: true,
      data: { message: "Stall deleted" },
    });
  } catch (error) {
    console.error("Delete stall error:", error);
    res.status(500).json({ success: false, error: "Failed to delete stall" });
  }
});

export default router;
