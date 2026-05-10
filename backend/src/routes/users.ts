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

// Get user profile
router.get("/profile", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ success: false, error: "No token provided" });
      return;
    }

    const token = authHeader.replace("Bearer ", "");
    let payload: AuthPayload;

    try {
      payload = verifyToken(token);
    } catch {
      res.status(401).json({ success: false, error: "Invalid token" });
      return;
    }

    const db = await getDatabase();
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);
    const profile = await profilesCollection.findOne({
      user_id: payload.userId,
    });

    if (!profile) {
      res.status(404).json({ success: false, error: "Profile not found" });
      return;
    }

    res.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ success: false, error: "Failed to get profile" });
  }
});

// Get user profile by ID (admin)
router.get("/profile/:userId", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { userId } = req.params;
    const db = await getDatabase();
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);
    const profile = await profilesCollection.findOne({ user_id: userId });

    if (!profile) {
      res.status(404).json({ success: false, error: "Profile not found" });
      return;
    }

    res.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ success: false, error: "Failed to get profile" });
  }
});

// Update user profile
router.put("/profile", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ success: false, error: "No token provided" });
      return;
    }

    const token = authHeader.replace("Bearer ", "");
    let payload: AuthPayload;

    try {
      payload = verifyToken(token);
    } catch {
      res.status(401).json({ success: false, error: "Invalid token" });
      return;
    }

    const updates = req.body;
    const db = await getDatabase();
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);

    const result = await profilesCollection.findOneAndUpdate(
      { user_id: payload.userId },
      {
        $set: {
          ...updates,
          updated_at: new Date().toISOString(),
        },
      },
      { returnDocument: "after" },
    );

    if (!result) {
      res.status(404).json({ success: false, error: "Profile not found" });
      return;
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ success: false, error: "Failed to update profile" });
  }
});

// Get user roles
router.get("/roles", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ success: false, error: "No token provided" });
      return;
    }

    const token = authHeader.replace("Bearer ", "");
    let payload: AuthPayload;

    try {
      payload = verifyToken(token);
    } catch {
      res.status(401).json({ success: false, error: "Invalid token" });
      return;
    }

    const db = await getDatabase();
    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);
    const roles = await userRolesCollection
      .find({ user_id: payload.userId })
      .project({ role: 1, _id: 0 })
      .toArray();

    res.json({
      success: true,
      data: roles.map((r) => r.role),
    });
  } catch (error) {
    console.error("Get roles error:", error);
    res.status(500).json({ success: false, error: "Failed to get roles" });
  }
});

// Check permission (RPC equivalent)
router.post("/check-permission", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ success: false, error: "No token provided" });
      return;
    }

    const { resource, action } = req.body;
    const token = authHeader.replace("Bearer ", "");
    let payload: AuthPayload;

    try {
      payload = verifyToken(token);
    } catch {
      res.status(401).json({ success: false, error: "Invalid token" });
      return;
    }

    const db = await getDatabase();
    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);
    const userRole = await userRolesCollection.findOne({
      user_id: payload.userId,
    });

    // Simple permission check: admin has all permissions
    const hasPermission = userRole?.role === "admin";

    res.json({
      success: true,
      data: hasPermission,
    });
  } catch (error) {
    console.error("Check permission error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to check permission" });
  }
});

// Upload valid ID (base64 payload for Supabase-backed metadata storage)
router.post("/valid-id", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ success: false, error: "No token provided" });
      return;
    }

    const token = authHeader.replace("Bearer ", "");
    let payload: AuthPayload;
    try {
      payload = verifyToken(token);
    } catch {
      res.status(401).json({ success: false, error: "Invalid token" });
      return;
    }

    const { fileName, fileType, fileData } = req.body;
    if (!fileName || !fileType || !fileData) {
      res
        .status(400)
        .json({
          success: false,
          error: "fileName, fileType, and fileData are required",
        });
      return;
    }

    const db = await getDatabase();
    const validId = {
      id: uuidv4(),
      user_id: payload.userId,
      file_name: fileName,
      file_type: fileType,
      file_url: fileData,
      storage_path: `inline/${payload.userId}/${Date.now()}-${fileName}`,
      created_at: new Date().toISOString(),
    };

    await db.collection(COLLECTIONS.USER_VALID_IDS).insertOne(validId);

    res.status(201).json({ success: true, data: validId });
  } catch (error) {
    console.error("Upload valid ID error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to upload valid ID" });
  }
});

router.get("/valid-ids", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ success: false, error: "No token provided" });
      return;
    }

    const token = authHeader.replace("Bearer ", "");
    let payload: AuthPayload;
    try {
      payload = verifyToken(token);
    } catch {
      res.status(401).json({ success: false, error: "Invalid token" });
      return;
    }

    const db = await getDatabase();
    const validIds = await db
      .collection(COLLECTIONS.USER_VALID_IDS)
      .find({ user_id: payload.userId })
      .sort({ created_at: -1 })
      .toArray();

    res.json({ success: true, data: validIds });
  } catch (error) {
    console.error("Get valid IDs error:", error);
    res.status(500).json({ success: false, error: "Failed to get valid IDs" });
  }
});

router.delete("/valid-id/:id", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ success: false, error: "No token provided" });
      return;
    }

    const token = authHeader.replace("Bearer ", "");
    let payload: AuthPayload;
    try {
      payload = verifyToken(token);
    } catch {
      res.status(401).json({ success: false, error: "Invalid token" });
      return;
    }

    const { id } = req.params;
    const db = await getDatabase();
    const result = await db
      .collection(COLLECTIONS.USER_VALID_IDS)
      .deleteOne({ id, user_id: payload.userId });

    if (result.deletedCount === 0) {
      res.status(404).json({ success: false, error: "Valid ID not found" });
      return;
    }

    res.json({ success: true, data: { message: "Valid ID deleted" } });
  } catch (error) {
    console.error("Delete valid ID error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete valid ID" });
  }
});

export default router;
