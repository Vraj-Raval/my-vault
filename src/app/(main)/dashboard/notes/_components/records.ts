import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

const note = z.object({
  id: z.uuid(),
  title: z.string(),
  task_id: z.uuid().nullable(),
  project_id: z.uuid().nullable(),
  event_id: z.uuid().nullable(),
  content: z.string(),
  tags: z.array(z.string()),
  updated_at: z.string(),
});

export type Note = z.infer<typeof note>;

const summary = note.pick({ id: true, title: true });
export type NoteSummary = z.infer<typeof summary>;

export async function readRecentNotes(): Promise<NoteSummary[] | null> {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const { data, error } = await db
    .from("notes")
    .select("id,title")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .order("id")
    .limit(4);
  const result = summary.array().safeParse(data);
  return error || !result.success ? null : result.data;
}

export async function readNotes(): Promise<Note[] | null> {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const notes: Note[] = [];
  const size = 100;
  while (true) {
    const { data, error } = await db
      .from("notes")
      .select("id,title,content,tags,updated_at,task_id,project_id,event_id")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .order("id")
      .range(notes.length, notes.length + size - 1);
    const page = note.array().safeParse(data);
    if (error || !page.success) return null;
    notes.push(...page.data);
    if (page.data.length < size) return notes;
  }
}
