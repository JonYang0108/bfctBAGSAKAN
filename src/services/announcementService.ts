import { supabase } from "@/integrations/supabase/client";
import {
  getAnnouncementLegacyType,
  sortAnnouncementsByPriority,
} from "@/lib/announcement-utils";
import type { AnnouncementFormValues, AnnouncementRow } from "@/types/domain";

type AnnouncementRowLike = Partial<AnnouncementRow> & {
  // supabase row may contain extra fields; we only care about these keys.
  id?: unknown;
  title?: unknown;
  content?: unknown;
  type?: unknown;
  status?: unknown;
  created_by?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
};

function toStringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function toString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

type AnnouncementStatus = "normal" | "warning" | "urgent";

function mapSupabaseAnnouncementRow(row: unknown): AnnouncementRow | null {

  if (!row || typeof row !== "object") return null;

  const r = row as AnnouncementRowLike;

  // If the table/columns differ, this will fail safely.
  if (!isNonEmptyString(r.id)) return null;
  if (!isNonEmptyString(r.title)) return null;
  if (!isNonEmptyString(r.content)) return null;

  // status/type can be strings; UI relies on `type` and `status`.
  const status = toString(r.status ?? r.type);

  const normalizedStatus: AnnouncementStatus =
    status === "normal" || status === "warning" || status === "urgent"
      ? status
      : "normal";

  const type = toString(
    r.type ?? getAnnouncementLegacyType(normalizedStatus),
  );


  const createdBy =
    r.created_by === null || r.created_by === undefined
      ? null
      : toStringOrNull(r.created_by);

  const createdAt = toString(r.created_at);
  const updatedAt = toString(r.updated_at);

  if (!createdAt) return null;
  if (!updatedAt) return null;

  return {
    id: toString(r.id),
    title: toString(r.title),
    content: toString(r.content),
    type,
    status,
    created_by: createdBy,
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

// Announcement Services using ONLY Supabase
export const announcementService = {
  async deleteAnnouncement(id: string): Promise<void> {
    const { error } = await supabase
      .from("announcements")
      .delete()
      .eq("id", id);

    if (error)
      throw new Error(
        error instanceof Error
          ? error.message
          : "Failed to delete announcement",
      );
  },

  async listAnnouncements(limit?: number): Promise<AnnouncementRow[]> {
    let query = supabase.from("announcements").select("*");
    if (typeof limit === "number") query = query.limit(limit);

    const { data, error } = await query;

    if (error)
      throw new Error(
        error instanceof Error
          ? error.message
          : "Failed to list announcements",
      );

    const mapped = (data ?? [])
      .map(mapSupabaseAnnouncementRow)
      .filter((x): x is AnnouncementRow => x !== null);

    return sortAnnouncementsByPriority(mapped);
  },

  async saveAnnouncement(
    values: AnnouncementFormValues,
    createdBy: string | null,
    id?: string,
  ): Promise<AnnouncementRow> {
    const validStatuses = ["normal", "warning", "urgent"] as const;
    const status: (typeof validStatuses)[number] = validStatuses.includes(
      values.status,
    )
      ? values.status
      : "normal";

    const type = getAnnouncementLegacyType(status);

    // Supabase client generics can infer `never` for unknown payload shapes in some setups.
    // Keep runtime shape, but explicitly cast at the call boundary.
    const payload = {
      title: values.title.trim(),
      content: values.content.trim(),
      status,
      type,
      created_by: createdBy,
    } as unknown as Record<string, unknown>;

    if (id) {
      const { data, error } = await (supabase as unknown as {
        from: (table: "announcements") => {
          update: (p: unknown) => {
            eq: (column: "id", value: string) => {
              select: (columns: "*") => {
                single: () => Promise<{
                  data: unknown;
                  error: unknown;
                }>;
              };
            };
          };
        };
      })
        .from("announcements")
        .update(payload)
        .eq("id", id)
        .select("*")
        .single();

      if (error)
        throw new Error(
          error instanceof Error
            ? error.message
            : "Failed to update announcement",
        );
      const mapped = mapSupabaseAnnouncementRow(data);
      if (!mapped)
        throw new Error(
          "Invalid announcement response from Supabase.",
        );
      return mapped;
    }

    const { data, error } = await (supabase as unknown as {
      from: (table: "announcements") => {
        insert: (p: unknown) => {
          select: (columns: "*") => {
            single: () => Promise<{
              data: unknown;
              error: unknown;
            }>;
          };
        };
      };
    })
      .from("announcements")
      .insert(payload)
      .select("*")
      .single();

    if (error)
      throw new Error(
        error instanceof Error
          ? error.message
          : "Failed to save announcement",
      );
    const mapped = mapSupabaseAnnouncementRow(data);
    if (!mapped)
      throw new Error(
        "Invalid announcement response from Supabase.",
      );
    return mapped;
  },
};

