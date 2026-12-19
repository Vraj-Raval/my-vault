"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { type Renewal, renewalFields } from "./records";

const path = "/dashboard/life-admin";
type Previous = Pick<Renewal, "id" | "updated_at" | "due_date" | "anchor_day">;

export async function saveRenewal(kind: Renewal["kind"], previous: Previous | null, form: FormData) {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const table = db.from("renewals");
  const action = form.get("action");
  const destination = kind === "Subscription" ? path + "?filter=Subscription" : path + "?filter=Document";
  if (previous && !z.uuid().safeParse(previous.id).success) redirect(path);
  if (previous && action === "complete") {
    const date = z.iso.date().safeParse(form.get("paid_on"));
    if (!date.success) redirect(path + "?error=date");
    const { error } = await db.rpc("complete_renewal", {
      item_id: previous.id,
      expected_version: previous.updated_at,
      paid_on: date.data,
    });
    if (error) redirect(path + "?error=save");
  } else {
    let query: ReturnType<typeof table.delete | typeof table.update | typeof table.insert>;
    if (previous && action === "delete") {
      query = table.delete();
    } else {
      const amount = String(form.get("amount") ?? "");
      const due = String(form.get("due_date"));
      const parsed = renewalFields.safeParse({
        kind,
        title: form.get("title"),
        frequency: form.get("frequency"),
        due_date: due,
        anchor_day: previous?.due_date === due ? previous.anchor_day : Number(due.slice(-2)),
        active: form.get("status") === "active",
        currency: form.get("currency"),
        amount_minor: amount ? Math.round(Number(amount) * 100) : null,
        notes: form.get("notes"),
        reference: form.get("reference"),
      });
      if (
        !parsed.success ||
        (kind === "Subscription" && !amount) ||
        (amount && !/^\d{1,10}(\.\d{1,2})?$/.test(amount))
      ) {
        redirect(path + "?error=input&" + (previous ? "edit=" + previous.id : "add=" + kind));
      }
      query = previous ? table.update(parsed.data) : table.insert({ ...parsed.data, user_id: userId });
    }
    if (previous) {
      query = query.eq("user_id", userId).eq("id", previous.id).eq("updated_at", previous.updated_at);
    }
    const { error } = await query.select("id").single();
    if (error) redirect(path + "?error=save");
  }
  revalidatePath("/dashboard", "layout");
  redirect(destination);
}
