"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { eventFields } from "./events-data";

const target = z.object({ id: z.uuid(), updated_at: z.iso.datetime({ offset: true }) });
const change = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), values: eventFields }),
  target.extend({ action: z.literal("edit"), values: eventFields }),
  target.extend({ action: z.literal("delete") }),
]);

export async function changeEvent(input: unknown) {
  const userId = await requireCurrentUserId();
  const parsed = change.safeParse(input);
  if (!parsed.success) return "Check the title, times and reminder.";
  const command = parsed.data;
  if (command.action !== "delete" && Date.parse(command.values.ends_at) <= Date.parse(command.values.starts_at)) {
    return "The end must be after the start.";
  }

  const db = await createClient();
  const events = db.from("events");
  const result =
    command.action === "create"
      ? await events
          .insert({ ...command.values, user_id: userId })
          .select("id")
          .single()
      : await (command.action === "delete" ? events.delete() : events.update(command.values))
          .eq("user_id", userId)
          .eq("id", command.id)
          .eq("updated_at", command.updated_at)
          .select("id")
          .maybeSingle();

  if (result.error) return "Could not save your change. Please try again.";
  if (!result.data) return "This event changed elsewhere. Copy your changes before refreshing.";
  revalidatePath("/dashboard/calendar");
  revalidatePath("/dashboard/default");
  return null;
}
