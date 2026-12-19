import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { readRide } from "../../my-ride/_components/records";
import type { Entry } from "./money";

export async function readMoney(): Promise<Entry[] | null> {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const entries: Entry[] = [];
  while (true) {
    const { data, error } = await db
      .from("money_entries")
      .select("id,updated_at,entry_date,kind,amount_minor,currency,category,description")
      .eq("user_id", userId)
      .order("entry_date", { ascending: false })
      .order("id")
      .range(entries.length, entries.length + 499)
      .returns<Entry[]>();
    if (error) return null;
    entries.push(...data);
    if (data.length < 500) break;
  }
  const rides = await readRide();
  if (rides === undefined) return entries;
  if (!rides) return null;
  for (const row of rides) {
    if (!row.amount_minor || !row.entry_date) continue;
    entries.push({
      id: "ride-" + row.id,
      rideId: row.id,
      kind: "expense",
      category: row.kind === "Expense" ? "My Ride" : row.kind,
      description: row.title,
      currency: row.currency,
      entry_date: row.entry_date,
      amount_minor: row.amount_minor,
      updated_at: row.updated_at,
    });
  }
  return entries.sort((a, b) => b.entry_date.localeCompare(a.entry_date));
}
