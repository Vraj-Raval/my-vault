import { addDays, format, parseISO, startOfISOWeek } from "date-fns";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

type Table = "habits" | "habit_checks" | "learning_items" | "weekly_reviews";
export type Version = { id: string; updated_at: string };

export function version({ id, updated_at }: Version) {
  return { id, updated_at };
}

const localDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dateKey(value = new Date()) {
  const parts = Object.fromEntries(localDate.formatToParts(value).map(({ type, value }) => [type, value]));
  return [parts.year, parts.month, parts.day].join("-");
}

export function shift(date: string, days: number) {
  return format(addDays(parseISO(date), days), "yyyy-MM-dd");
}

export function monday(date?: string) {
  const input = z.iso.date().safeParse(date);
  const day = input.success && input.data >= "1900-01-01" && input.data <= "9998-12-31" ? input.data : dateKey();
  return format(startOfISOWeek(parseISO(day)), "yyyy-MM-dd");
}

export async function readRows<T>(table: Table, schema: z.ZodType<T>, week?: string) {
  const user = await requireCurrentUserId();
  const db = await createClient();
  const rows: T[] = [];
  while (true) {
    const query = db.from(table).select("*").eq("user_id", user);
    if (table === "habit_checks" && week) query.gte("check_date", week).lt("check_date", shift(week, 7));
    if (table === "weekly_reviews" && week) query.eq("week_start", week);
    const { data, error } = await query.order("id").range(rows.length, rows.length + 499);
    const page = schema.array().safeParse(data);
    if (error || !page.success) return null;
    rows.push(...page.data);
    if (page.data.length < 500) return rows;
  }
}

// Called only by route actions after validation. Never trust a form-supplied owner.
export async function writeRow(table: Table, previous: Version | null, values: Record<string, unknown> | null) {
  const user = await requireCurrentUserId();
  const db = await createClient();
  const relation = db.from(table);
  if (!previous && !values) return false;
  const change = previous
    ? (values ? relation.update(values) : relation.delete())
        .eq("user_id", user)
        .eq("id", previous.id)
        .eq("updated_at", previous.updated_at)
    : relation.insert({ ...values, user_id: user });
  const { error } = await change.select("id").single();
  return !error;
}
