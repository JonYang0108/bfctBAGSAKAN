import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { getDatabase, COLLECTIONS } from "../config/database.js";
import { verifyToken, AuthPayload } from "../config/auth.js";

const router = Router();

// Get user notifications
router.get("/", async (req: Request, res: Response) => {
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
    const notificationsCollection = db.collection(COLLECTIONS.NOTIFICATIONS);

    const notifications = await notificationsCollection
      .find({ user_id: payload.userId })
      .sort({ created_at: -1 })
      .toArray();

    res.json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    console.error("Get notifications error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to get notifications" });
  }
});

// Mark notification as read
router.put("/:id/read", async (req: Request, res: Response) => {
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
    const notificationsCollection = db.collection(COLLECTIONS.NOTIFICATIONS);

    const result = await notificationsCollection.findOneAndUpdate(
      { id, user_id: payload.userId },
      { $set: { is_read: true } },
      { returnDocument: "after" },
    );

    if (!result) {
      res.status(404).json({ success: false, error: "Notification not found" });
      return;
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Mark as read error:", error);
    res.status(500).json({ success: false, error: "Failed to mark as read" });
  }
});

// Mark all as read
router.put("/read-all", async (req: Request, res: Response) => {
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
    const notificationsCollection = db.collection(COLLECTIONS.NOTIFICATIONS);

    await notificationsCollection.updateMany(
      { user_id: payload.userId, is_read: false },
      { $set: { is_read: true } },
    );

    res.json({
      success: true,
      data: { message: "All notifications marked as read" },
    });
  } catch (error) {
    console.error("Mark all as read error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to mark all as read" });
  }
});

// Delete notification
router.delete("/:id", async (req: Request, res: Response) => {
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
    const notificationsCollection = db.collection(COLLECTIONS.NOTIFICATIONS);

    const result = await notificationsCollection.deleteOne({
      id,
      user_id: payload.userId,
    });

    if (result.deletedCount === 0) {
      res.status(404).json({ success: false, error: "Notification not found" });
      return;
    }

    res.json({
      success: true,
      data: { message: "Notification deleted" },
    });
  } catch (error) {
    console.error("Delete notification error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete notification" });
  }
});

export default router;
