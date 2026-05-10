import { randomUUID } from "crypto";
import { supabaseAdmin } from "./integrations/supabase/adminClient.js";

type AppRole = "admin" | "staff" | "vendor";

type SeedAccount = {
  email: string;
  password: string;
  fullName: string;
  role: AppRole;
};

const ACCOUNTS: SeedAccount[] = [
  {
    email: "admin@stallhub.com",
    password: "ADMIN_2026",
    fullName: "System Administrator",
    role: "admin",
  },
  {
    email: "staff1@stallhub.com",
    password: "STAFF1_2026",
    fullName: "Staff #1",
    role: "staff",
  },
  {
    email: "staff2@stallhub.com",
    password: "STAFF2_2026",
    fullName: "Staff #2",
    role: "staff",
  },
  {
    email: "staff3@stallhub.com",
    password: "STAFF3_2026",
    fullName: "Staff #3",
    role: "staff",
  },
];

async function findUserIdByEmail(email: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.auth.admin.listUsers();

  if (error) throw error;

  const u = data.users.find(
    (x) => x.email?.toLowerCase() === email.toLowerCase(),
  );

  return u?.id ?? null;
}

async function upsertProfile(params: {
  userId: string;
  email: string;
  fullName: string;
}): Promise<void> {
  const now = new Date().toISOString();

  const { error } = await supabaseAdmin.from("profiles").upsert({
    id: randomUUID(),
    user_id: params.userId,
    email: params.email,
    full_name: params.fullName,
    phone: null,
    business_name: null,
    address: null,
    avatar_url: null,
    birthdate: null,
    contact_number: null,
    account_status: "active",
    decline_reason: null,
    created_at: now,
    updated_at: now,
  });

  if (error) throw error;
}

async function upsertUserRole(params: {
  userId: string;
  role: AppRole;
}): Promise<void> {
  const { error } = await supabaseAdmin.from("user_roles").upsert({
    id: randomUUID(),
    user_id: params.userId,
    role: params.role,
  });

  if (error) throw error;
}

async function seedAccounts() {
  console.log("Seeding via Supabase (Auth + profiles + user_roles)...");

  for (const account of ACCOUNTS) {
    console.log(`\n▶ ${account.role}: ${account.email}`);

    const existingUserId = await findUserIdByEmail(account.email);

    if (!existingUserId) {
      console.log("Creating Supabase Auth user...");

      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: account.email,
        password: account.password,
        email_confirm: true,
        user_metadata: {
          full_name: account.fullName,
          role: account.role,
        },
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("User creation failed");
      }

      await upsertProfile({
        userId: data.user.id,
        email: account.email,
        fullName: account.fullName,
      });

      await upsertUserRole({
        userId: data.user.id,
        role: account.role,
      });

      console.log(`✅ ${account.role} seeded`);
    } else {
      console.log(`⚠️ User already exists (${existingUserId})`);

      await upsertProfile({
        userId: existingUserId,
        email: account.email,
        fullName: account.fullName,
      });

      await upsertUserRole({
        userId: existingUserId,
        role: account.role,
      });

      console.log(`✅ ${account.role} ensured`);
    }
  }

  console.log("\n=====================================");
  console.log("Seed complete!");
  console.log("=====================================");
}

seedAccounts().catch((error) => {
  console.error("Seed error:", error);
  process.exit(1);
});
