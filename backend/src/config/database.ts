import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { v4 as uuidv4 } from "uuid";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || "";

const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("SUPABASE_URL and a Supabase key are required");
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    "[backend] Using anon key fallback for Supabase backend client in dev.",
  );
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});

type Row = Record<string, unknown>;
type Query = Record<string, unknown>;

class Cursor {
  private readonly modifiers: Array<(rows: Row[]) => Row[]> = [];

  constructor(private readonly rowsPromise: Promise<Row[]>) {}

  project(projection: Record<string, 0 | 1>) {
    this.modifiers.push((rows) => {
      const includeKeys = Object.entries(projection)
        .filter(([, value]) => value === 1)
        .map(([key]) => key);
      const excludeKeys = Object.entries(projection)
        .filter(([, value]) => value === 0)
        .map(([key]) => key);

      return rows.map((row) => {
        const next = { ...row };
        if (includeKeys.length > 0) {
          return includeKeys.reduce<Row>((acc, key) => {
            acc[key] = next[key];
            return acc;
          }, {});
        }
        excludeKeys.forEach((key) => {
          delete next[key];
        });
        return next;
      });
    });
    return this;
  }

  sort(orderBy: Record<string, 1 | -1>) {
    this.modifiers.push((rows) => {
      const [[key, direction]] = Object.entries(orderBy);
      return [...rows].sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        if (av === bv) return 0;
        if (av === undefined || av === null) return 1;
        if (bv === undefined || bv === null) return -1;
        return av > bv ? direction : -direction;
      });
    });
    return this;
  }

  limit(count: number) {
    this.modifiers.push((rows) => rows.slice(0, count));
    return this;
  }

  async toArray() {
    let rows = await this.rowsPromise;
    for (const modifier of this.modifiers) {
      rows = modifier(rows);
    }
    return rows;
  }
}

function matchesQuery(row: Row, query: Query): boolean {
  return Object.entries(query).every(([key, expected]) => {
    const value = row[key];
    if (expected && typeof expected === "object" && !Array.isArray(expected)) {
      const operator = expected as Record<string, unknown>;
      if ("$in" in operator && Array.isArray(operator.$in)) {
        return operator.$in.includes(value as never);
      }
      return value === expected;
    }
    return value === expected;
  });
}

function resolveIdentity(row: Row): Query {
  if (row.id) return { id: row.id };
  if (row.user_id && row.role) return { user_id: row.user_id, role: row.role };
  if (row.user_id) return { user_id: row.user_id };
  if (row.email) return { email: row.email };
  throw new Error("Unable to resolve row identity for update/delete");
}

async function fetchRows(table: string): Promise<Row[]> {
  const { data, error } = await supabase.from(table).select("*");
  if (error) throw error;
  return (data || []) as Row[];
}

async function updateByIdentity(table: string, identity: Query, update: Query) {
  let query = supabase.from(table).update(update);
  Object.entries(identity).forEach(([key, value]) => {
    query = query.eq(key, value as never);
  });
  const { error } = await query;
  if (error) throw error;
}

class Collection {
  constructor(private readonly table: string) {}

  async findOne(query: Query) {
    const rows = await fetchRows(this.table);
    return rows.find((row) => matchesQuery(row, query)) || null;
  }

  find(query: Query) {
    const rowsPromise = fetchRows(this.table).then((rows) =>
      rows.filter((row) => matchesQuery(row, query)),
    );
    return new Cursor(rowsPromise);
  }

  async insertOne(document: Row) {
    const payload = { id: document.id || uuidv4(), ...document };
    const { error } = await supabase.from(this.table).insert(payload);
    if (error) throw error;
    return { insertedId: payload.id };
  }

  async insertMany(documents: Row[]) {
    const payload = documents.map((doc) => ({
      id: doc.id || uuidv4(),
      ...doc,
    }));
    const { error } = await supabase.from(this.table).insert(payload);
    if (error) throw error;
    return { insertedCount: payload.length };
  }

  async findOneAndUpdate(
    filter: Query,
    update: { $set: Query },
    _options?: Record<string, unknown>,
  ) {
    const row = await this.findOne(filter);
    if (!row) return null;
    await updateByIdentity(this.table, resolveIdentity(row), update.$set);
    return { ...row, ...update.$set };
  }

  async updateOne(filter: Query, update: { $set: Query }) {
    const row = await this.findOne(filter);
    if (!row) return { matchedCount: 0, modifiedCount: 0 };
    await updateByIdentity(this.table, resolveIdentity(row), update.$set);
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async updateMany(filter: Query, update: { $set: Query }) {
    const rows = (await fetchRows(this.table)).filter((row) =>
      matchesQuery(row, filter),
    );
    for (const row of rows) {
      await updateByIdentity(this.table, resolveIdentity(row), update.$set);
    }
    return { matchedCount: rows.length, modifiedCount: rows.length };
  }

  async deleteOne(filter: Query) {
    const row = await this.findOne(filter);
    if (!row) return { deletedCount: 0 };
    let query = supabase.from(this.table).delete();
    Object.entries(resolveIdentity(row)).forEach(([key, value]) => {
      query = query.eq(key, value as never);
    });
    const { error } = await query;
    if (error) throw error;
    return { deletedCount: 1 };
  }

  async createIndex() {
    return true;
  }
}

class Database {
  collection(name: string) {
    return new Collection(name);
  }
}

let db: Database | null = null;

export async function connectToDatabase(): Promise<Database> {
  if (!db) {
    db = new Database();
    console.log("Connected to Supabase");
  }
  return db;
}

export async function getDatabase(): Promise<Database> {
  return connectToDatabase();
}

export async function closeDatabase(): Promise<void> {
  db = null;
}

export const COLLECTIONS = {
  ANNOUNCEMENTS: "announcements",
  NOTIFICATIONS: "notifications",
  PAYMENTS: "payments",
  PROFILES: "profiles",
  STALLS: "stalls",
  USER_ROLES: "user_roles",
  USER_VALID_IDS: "user_valid_ids",
  VENDOR_REQUESTS: "vendor_requests",
} as const;

export async function createIndexes(): Promise<void> {
  console.log(
    "Supabase handles indexes at schema level; skipping runtime index creation",
  );
}
