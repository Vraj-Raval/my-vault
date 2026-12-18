import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

export const eventFields = z.object({
  title: z.string().trim().min(1).max(250),
  details: z.string().max(5000),
  starts_at: z.iso.datetime({ offset: true }),
  ends_at: z.iso.datetime({ offset: true }),
  reminder_minutes: z.union([z.literal(0), z.literal(15), z.literal(60), z.literal(1440)]).nullable(),
});

const record = eventFields.extend({ id: z.uuid(), updated_at: z.string() });
export type CalendarEvent = z.infer<typeof record>;

export async function readEvents(upcomingOnly = false): Promise<CalendarEvent[] | null> {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const events: CalendarEvent[] = [];
  const now = new Date().toISOString();
  while (true) {
    const query = db
      .from("events")
      .select("id,title,details,starts_at,ends_at,reminder_minutes,updated_at")
      .eq("user_id", userId)
      .order("starts_at")
      .order("id")
      .range(events.length, events.length + 199);
    if (upcomingOnly) query.gt("ends_at", now);
    const { data, error } = await query;
    const page = record.array().safeParse(data);
    if (error || !page.success) return null;
    events.push(...page.data);
    if (page.data.length < 200) return events;
  }
}
