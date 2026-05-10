import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { createClient } from "@supabase/supabase-js";
import { getDatabase, COLLECTIONS } from "../config/database.js";
import { generateToken, AuthPayload, verifyToken } from "../config/auth.js";

const router = Router();
const supabaseUrl = process.env.SUPABASE_URL || "";

const supabaseAnonKey =
  process.env.SUPABASE_ANON_KEY || "";

// Debug logs
console.log("SUPABASE_URL:", supabaseUrl);
console.log(
  "SUPABASE_ANON_KEY EXISTS:",
  !!supabaseAnonKey
);
const supabaseAuth =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false },
      })
    : null;
const DEV_SEEDED_CREDENTIALS: Record<
  string,
  { password: string; role: "admin" | "staff" | "vendor" }
> = {
  "admin@stallhub.com": { password: "ADMIN_2026", role: "admin" },
  "staff1@stallhub.com": { password: "STAFF1_2026", role: "staff" },
  "staff2@stallhub.com": { password: "STAFF2_2026", role: "staff" },
  "staff3@stallhub.com": { password: "STAFF3_2026", role: "staff" },
};

// Register (creates vendor request, not direct login)
router.post("/register", async (req: Request, res: Response) => {
  try {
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
    const profilesCollection = db.collection(COLLECTIONS.PROFILES);

    // Check if email already exists
    const existingProfile = await profilesCollection.findOne({ email });
    if (existingProfile) {
      res.status(400).json({
        success: false,
        error: "Email already registered",
      });
      return;
    }

    if (!supabaseAuth) {
      res
        .status(500)
        .json({ success: false, error: "Auth provider is not configured" });
      return;
    }
    const signUpResult = await supabaseAuth.auth.signUp({ email, password });
    if (signUpResult.error || !signUpResult.data.user) {
      res.status(400).json({
        success: false,
        error: signUpResult.error?.message || "Registration failed",
      });
      return;
    }
    const userId = signUpResult.data.user.id;

    // Create profile
    const profile = {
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
      account_status: "pending",
      decline_reason: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await profilesCollection.insertOne(profile);

    // Create vendor request
    const vendorRequest = {
      id: uuidv4(),
      user_id: userId,
      email,
      full_name: fullName,
      phone: phone || "",
      business_name: businessName || null,
      address: address || "",
      status: "pending",
      decline_reason: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await db.collection(COLLECTIONS.VENDOR_REQUESTS).insertOne(vendorRequest);

    res.status(201).json({
      success: true,
      data: {
        message:
          "Registration submitted for approval. You will be notified once approved.",
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({
      success: false,
      error: "Registration failed",
    });
  }
});

// Login (only approved users)
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        error: "Email and password are required",
      });
      return;
    }

    if (!supabaseAuth) {
      res.status(500).json({
        success: false,
        error: "Auth provider is not configured",
      });
      return;
    }

    const db = await getDatabase();

    const normalizedEmail = String(email).toLowerCase();

    const loginResult = await supabaseAuth.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    let resolvedUserId: string;
    let resolvedEmail: string;

    if (loginResult.data.user) {
      resolvedUserId = loginResult.data.user.id;
      resolvedEmail = loginResult.data.user.email ?? normalizedEmail;
    } else {
      const fallback = DEV_SEEDED_CREDENTIALS[normalizedEmail];

      if (!fallback || fallback.password !== password) {
        res.status(401).json({
          success: false,
          error: "Invalid credentials",
        });
        return;
      }

      const profilesCollection = db.collection(COLLECTIONS.PROFILES);

      const fallbackProfile = await profilesCollection.findOne({
        email: normalizedEmail,
      });

      if (!fallbackProfile?.user_id) {
        res.status(401).json({
          success: false,
          error: "Invalid credentials",
        });
        return;
      }

      resolvedUserId = String(fallbackProfile.user_id);
      resolvedEmail = normalizedEmail;
    }

    const profilesCollection = db.collection(COLLECTIONS.PROFILES);

    const profile = await profilesCollection.findOne({
      user_id: resolvedUserId,
    });

    if (!profile) {
      res.status(404).json({
        success: false,
        error: "Profile not found",
      });
      return;
    }

    if (profile.account_status === "pending") {
      res.status(403).json({
        success: false,
        error: "Account not yet approved. Please wait for admin approval.",
      });
      return;
    }

    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);

    const userRole = await userRolesCollection.findOne({
      user_id: resolvedUserId,
    });

    const role: "admin" | "staff" | "vendor" =
      userRole?.role === "admin" ||
      userRole?.role === "staff" ||
      userRole?.role === "vendor"
        ? userRole.role
        : "vendor";

    const token = generateToken({
      userId: resolvedUserId,
      email: resolvedEmail,
      role,
    });

    res.json({
      success: true,
      data: {
        user: {
          id: resolvedUserId,
          email: resolvedEmail,
          role,
        },
        token,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      error: "Login failed",
    });
  }
});

// Get current user
router.get("/me", async (req: Request, res: Response) => {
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
      res.status(404).json({ success: false, error: "User not found" });
      return;
    }

    const userRolesCollection = db.collection(COLLECTIONS.USER_ROLES);
    const userRole = await userRolesCollection.findOne({
      user_id: payload.userId,
    });

    res.json({
      success: true,
      data: {
        user: {
          id: profile.user_id,
          email: profile.email,
          fullName: profile.full_name,
          role: userRole?.role || "vendor",
          accountStatus: profile.account_status,
        },
      },
    });
  } catch (error) {
    console.error("Get current user error:", error);
    res.status(500).json({ success: false, error: "Failed to get user" });
  }
});

// Logout (client-side token removal, but we can track it)
router.post("/logout", async (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: { message: "Logged out successfully" },
  });
});

export default router;
