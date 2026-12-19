"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { applicationFields } from "./records";

const path = "/dashboard/career";

export async function saveApplication(id: string | null, version: string | null, form: FormData) {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const table = db.from("applications");
  const parsed = applicationFields.safeParse({
    ...Object.fromEntries(form),
    applied_on: form.get("applied_on") || null,
    task_id: form.get("task_id") || null,
    event_id: form.get("event_id") || null,
  });
  const removing = form.get("remove") === "yes";
  if ((id !== null && !z.uuid().safeParse(id).success) || (removing && !id)) redirect(path);
  let query: ReturnType<typeof table.delete | typeof table.update | typeof table.insert>;
  if (removing && id) {
    query = table.delete();
  } else {
    if (!parsed.success) redirect(path + "?error=input&edit=" + (id ?? "new"));
    query = id ? table.update(parsed.data) : table.insert({ ...parsed.data, user_id: userId });
  }
  if (id)
    query = query
      .eq("user_id", userId)
      .eq("id", id)
      .eq("updated_at", version ?? "");
  const { error } = await query.select("id").single();
  if (error) redirect(path + "?error=save");
  revalidatePath(path);
  redirect(path);
}
