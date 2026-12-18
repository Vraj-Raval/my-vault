"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

const link = z.union([z.uuid(), z.literal("")]).transform((id) => id || null);
const values = z.object({
  task_id: link,
  project_id: link,
  event_id: link,
  title: z.string().trim().min(1).max(250),
  content: z.string().max(50000),
  tags: z
    .string()
    .max(500)
    .transform((text) => {
      const tags = text
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);
      return [...new Set(tags)];
    }),
});
const target = z.object({ id: z.uuid(), updated_at: z.iso.datetime({ offset: true }) });
const change = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), values }),
  target.extend({ action: z.literal("edit"), values }),
  target.extend({ action: z.literal("delete") }),
]);

export async function changeNote(input: unknown) {
  const userId = await requireCurrentUserId();
  const parsed = change.safeParse(input);
  if (!parsed.success) return "Check the title, content and tags before saving.";
  const command = parsed.data;
  const db = await createClient();
  const notes = db.from("notes");
  const result =
    command.action === "create"
      ? await notes
          .insert({ user_id: userId, ...command.values })
          .select("id")
          .single()
      : await (command.action === "delete" ? notes.delete() : notes.update(command.values))
          .eq("user_id", userId)
          .eq("id", command.id)
          .eq("updated_at", command.updated_at)
          .select("id")
          .maybeSingle();

  if (result.error) return "Could not save your change. Please try again.";
  if (!result.data) return "This note changed or was deleted elsewhere. Copy your draft before refreshing.";
  revalidatePath("/dashboard/notes");
  revalidatePath("/dashboard/productivity");
  return null;
}
