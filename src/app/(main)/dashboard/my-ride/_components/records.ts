import { cache } from "react";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { currencies } from "../../finance/_components/money";

export const rideKinds = ["Bike", "Odometer", "Fuel", "Service", "Expense", "Document", "Reminder"] as const;
export type RideKind = (typeof rideKinds)[number];

const km = z.int().min(0).max(9999999);
export const rideFields = z.object({
  kind: z.enum(rideKinds),
  title: z.string().trim().min(1).max(180),
  entry_date: z.iso.date().nullable(),
  odometer: km.nullable(),
  model_year: z.int().min(1800).max(2200).nullable(),
  registration: z.string().trim().max(80),
  garage: z.string().trim().max(150),
  litres: z.number().positive().max(999999.999).nullable(),
  amount_minor: z.int().positive().max(999999999999).nullable(),
  currency: z.enum(currencies),
  due_date: z.iso.date().nullable(),
  due_km: km.positive().nullable(),
  done: z.boolean(),
  reference: z.string().trim().max(1000),
  notes: z.string().trim().max(5000),
});

const record = rideFields.extend({ id: z.uuid(), updated_at: z.string() });
export type Ride = z.infer<typeof record>;

export const readRide = cache(async (): Promise<Ride[] | null | undefined> => {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const rows: Ride[] = [];
  while (true) {
    const { data, error } = await db
      .from("ride_entries")
      .select("*")
      .eq("user_id", userId)
      .order("entry_date", { ascending: false, nullsFirst: false })
      .order("id")
      .range(rows.length, rows.length + 499);
    if (error?.code === "PGRST205" && !rows.length) return undefined;
    const page = record.array().safeParse(data);
    if (error || !page.success) return null;
    rows.push(...page.data);
    if (page.data.length < 500) return rows;
  }
});

export function currentKm(rows: Ride[]) {
  return rows.reduce((max, row) => Math.max(max, row.odometer ?? 0), 0);
}

export async function readRideReminders() {
  const rows = await readRide();
  if (rows === undefined) return [];
  if (!rows) return null;
  const reading = currentKm(rows);
  return rows.flatMap((row) =>
    !row.done && (row.due_date || row.due_km)
      ? [
          {
            id: row.id,
            title: row.title,
            start: row.due_date,
            reached: row.due_km && reading >= row.due_km ? row.due_km : null,
          },
        ]
      : [],
  );
}
