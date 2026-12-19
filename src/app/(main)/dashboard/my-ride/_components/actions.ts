"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { type RideKind, rideFields } from "./records";

const path = "/dashboard/my-ride";

export async function saveRide(kind: RideKind, id: string | null, version: string | null, form: FormData) {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const table = db.from("ride_entries");
  if (!rideFields.shape.kind.safeParse(kind).success || (id !== null && !z.uuid().safeParse(id).success)) {
    redirect(path);
  }
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const number = (key: string) => (text(key) ? Number(text(key)) : null);
  const amount = text("amount");
  let query: ReturnType<typeof table.delete | typeof table.update | typeof table.insert>;
  if (id && text("remove") === "yes") {
    query = table.delete();
  } else {
    const parsed = rideFields.safeParse({
      kind,
      title: text("title") || (kind === "Odometer" || kind === "Fuel" ? kind : ""),
      entry_date: text("entry_date") || null,
      odometer: number("odometer"),
      model_year: number("model_year"),
      registration: text("registration"),
      garage: text("garage"),
      litres: number("litres"),
      amount_minor: amount ? Math.round(Number(amount) * 100) : null,
      currency: text("currency") || "INR",
      due_date: text("due_date") || null,
      due_km: number("due_km"),
      done: text("status") === "done",
      reference: text("reference"),
      notes: text("notes"),
    });
    if (
      !parsed.success ||
      (amount && !/^\d{1,10}(\.\d{1,2})?$/.test(amount)) ||
      (kind === "Reminder" && !parsed.data.due_date && !parsed.data.due_km)
    ) {
      redirect(path + "?error=input&" + (id ? "edit=" + id : "add=" + kind));
    }
    query = id ? table.update(parsed.data) : table.insert({ ...parsed.data, user_id: userId });
  }
  if (id) {
    query = query
      .eq("user_id", userId)
      .eq("id", id)
      .eq("kind", kind)
      .eq("updated_at", version ?? "");
  }
  const { error } = await query.select("id").single();
  if (error) redirect(path + "?error=save");
  revalidatePath("/dashboard", "layout");
  redirect(path);
}
