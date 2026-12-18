import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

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
    if (data.length < 500) return entries;
  }
}
