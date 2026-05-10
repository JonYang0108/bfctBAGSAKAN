import type { AnnouncementStatus } from "@/types/domain";

export const announcementPriority: Record<AnnouncementStatus, number> = {
  urgent: 0,
  warning: 1,
  normal: 2,
};

export function normalizeAnnouncementStatus(input: {
  status?: string | null;
  type?: string | null;
}): AnnouncementStatus {
  if (input.status === "urgent" || input.type === "urgent") {
    return "urgent";
  }

  if (input.status === "warning" || input.type === "warning") {
    return "warning";
  }

  return "normal";
}

export function getAnnouncementLegacyType(status: AnnouncementStatus): string {
  if (status === "urgent") {
    return "urgent";
  }

  if (status === "warning") {
    return "warning";
  }

  return "info";
}

export function sortAnnouncementsByPriority<
  T extends {
    created_at: string;
    status?: string | null;
    type?: string | null;
  },
>(announcements: T[]): T[] {
  return [...announcements].sort((left, right) => {
    const leftPriority =
      announcementPriority[normalizeAnnouncementStatus(left)];
    const rightPriority =
      announcementPriority[normalizeAnnouncementStatus(right)];

    if (leftPriority !== rightPriority) {
      return leftPriority - rightPriority;
    }

    return (
      new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
    );
  });
}
