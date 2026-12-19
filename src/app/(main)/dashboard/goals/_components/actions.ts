"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { goalFields } from "./records";

const path = "/dashboard/goals";

function minor(value: FormDataEntryValue | null) {
  if (!value) return null;
  return typeof value === "string" && /^\d+(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : NaN;
}

export async function saveGoal(id: string | null, version: string | null, form: FormData) {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const table = db.from("goals");
  const lines = String(form.get("milestones") ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const parsed = goalFields.safeParse({
    title: form.get("title"),
    kind: form.get("kind"),
    task_id: form.get("task") || null,
    target_date: form.get("date") || null,
    currency: form.get("currency"),
    target_minor: minor(form.get("target")),
    saved_minor: minor(form.get("saved")) ?? 0,
    done: form.get("status") === "done",
    milestones: lines.map((line) => ({ title: line.replace(/^\[x\]\s*/i, ""), done: /^\[x\]/i.test(line) })),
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
  revalidatePath("/dashboard", "layout");
  redirect(path);
}
