import { supabase } from "@/integrations/supabase/client";
import { getAnnouncementLegacyType, sortAnnouncementsByPriority } from "@/lib/announcement-utils";
import type { AnnouncementFormValues, AnnouncementRow } from "@/types/domain";

export const announcementService = {
  async deleteAnnouncement(id: string) {
    const { error } = await supabase.from("announcements").delete().eq("id", id);

    if (error) {
      throw error;
    }
  },

  async listAnnouncements(limit?: number): Promise<AnnouncementRow[]> {
    let query = supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });

    if (typeof limit === "number") {
      query = query.limit(limit);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return sortAnnouncementsByPriority(data ?? []);
  },

  async saveAnnouncement(
    values: AnnouncementFormValues,
    createdBy: string | null,
    id?: string,
  ): Promise<AnnouncementRow> {
    // Ensure status is valid - add fallback to 'normal' if invalid
    const validStatuses = ["normal", "warning", "urgent"] as const;
    const status = validStatuses.includes(values.status)
      ? values.status
      : "normal";

    // Map status to both status and type fields for proper display in all dashboards
    const legacyType = getAnnouncementLegacyType(status);
    const payload = {
      content: values.content.trim(),
      created_by: createdBy,
      status: status,
      title: values.title.trim(),
      type: legacyType,
    };

    const query = id
      ? supabase.from("announcements").update(payload).eq("id", id).select().single()
      : supabase.from("announcements").insert(payload).select().single();

    const { data, error } = await query;

    if (error) {
      console.error("Announcement save error:", error.message);
      throw error;
    }

    return data;
  },
};
