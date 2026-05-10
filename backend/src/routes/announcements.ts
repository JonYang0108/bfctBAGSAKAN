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

// Get all announcements
router.get("/", async (req: Request, res: Response) => {
  try {
    const { limit } = req.query;
    const db = await getDatabase();
    const announcementsCollection = db.collection(COLLECTIONS.ANNOUNCEMENTS);

    let cursor = announcementsCollection.find({}).sort({ created_at: -1 });

    if (limit) {
      cursor = cursor.limit(parseInt(limit as string));
    }

    const announcements = await cursor.toArray();

    res.json({
      success: true,
      data: announcements,
    });
  } catch (error) {
    console.error("Get announcements error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to get announcements" });
  }
});

// Create announcement
router.post("/", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { title, content, status } = req.body;

    if (!title || !content) {
      res.status(400).json({
        success: false,
        error: "Title and content are required",
      });
      return;
    }

    const validStatuses = ["normal", "warning", "urgent"];
    const announcementStatus = validStatuses.includes(status)
      ? status
      : "normal";

    // Map status to type (for backward compatibility)
    const legacyType = getAnnouncementLegacyType(announcementStatus);

    const db = await getDatabase();
    const announcement = {
      id: uuidv4(),
      title,
      content,
      type: legacyType,
      status: announcementStatus,
      created_by: admin.userId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await db.collection(COLLECTIONS.ANNOUNCEMENTS).insertOne(announcement);

    res.status(201).json({
      success: true,
      data: announcement,
    });
  } catch (error) {
    console.error("Create announcement error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to create announcement" });
  }
});

// Update announcement
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { id } = req.params;
    const { title, content, status } = req.body;

    const validStatuses = ["normal", "warning", "urgent"];
    const announcementStatus = validStatuses.includes(status)
      ? status
      : "normal";
    const legacyType = getAnnouncementLegacyType(announcementStatus);

    const db = await getDatabase();
    const result = await db
      .collection(COLLECTIONS.ANNOUNCEMENTS)
      .findOneAndUpdate(
        { id },
        {
          $set: {
            title,
            content,
            type: legacyType,
            status: announcementStatus,
            updated_at: new Date().toISOString(),
          },
        },
        { returnDocument: "after" },
      );

    if (!result) {
      res.status(404).json({ success: false, error: "Announcement not found" });
      return;
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Update announcement error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to update announcement" });
  }
});

// Delete announcement
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const admin = await verifyAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: "Admin access required" });
      return;
    }

    const { id } = req.params;
    const db = await getDatabase();
    const result = await db
      .collection(COLLECTIONS.ANNOUNCEMENTS)
      .deleteOne({ id });

    if (result.deletedCount === 0) {
      res.status(404).json({ success: false, error: "Announcement not found" });
      return;
    }

    res.json({
      success: true,
      data: { message: "Announcement deleted" },
    });
  } catch (error) {
    console.error("Delete announcement error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete announcement" });
  }
});

// Helper function to map status to legacy type (for backward compatibility)
function getAnnouncementLegacyType(status: string): string {
  switch (status) {
    case "urgent":
      return "critical";
    case "warning":
      return "alert";
    default:
      return "info";
  }
}

export default router;
