import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { currencies, money } from "../../finance/_components/money";

export const frequencies = ["Once", "Weekly", "Monthly", "Quarterly", "Yearly"] as const;
export const renewalFields = z.object({
  title: z.string().trim().min(1).max(180),
  kind: z.enum(["Subscription", "Document"]),
  due_date: z.iso.date(),
  anchor_day: z.int().min(1).max(31),
  frequency: z.enum(frequencies),
  amount_minor: z.int().positive().max(999999999999).nullable(),
  currency: z.enum(currencies),
  active: z.boolean(),
  reference: z.string().trim().max(1000),
  notes: z.string().trim().max(5000),
});

const record = renewalFields.extend({ id: z.uuid(), updated_at: z.string() });
export type Renewal = z.infer<typeof record>;

export async function readRenewals() {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const rows: Renewal[] = [];
  while (true) {
    const { data, error } = await db
      .from("renewals")
      .select("*")
      .eq("user_id", userId)
      .order("due_date")
      .order("id")
      .range(rows.length, rows.length + 499);
    if (error?.code === "PGRST205" && !rows.length) return undefined;
    const page = record.array().safeParse(data);
    if (error || !page.success) return null;
    rows.push(...page.data);
    if (page.data.length < 500) return rows;
  }
}

export type RenewalDate = { id: string; title: string; start: string };

export async function readRenewalDates(): Promise<RenewalDate[] | null> {
  const rows = await readRenewals();
  if (rows === undefined) return [];
  if (!rows) return null;
  return rows
    .filter((item) => item.active)
    .map((item) => ({
      id: item.id,
      title: item.title + (item.amount_minor ? " / " + money(item.amount_minor, item.currency) : ""),
      start: item.due_date,
    }));
}
