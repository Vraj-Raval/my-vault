"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { currencies, kinds } from "./money";

const values = z.object({
  kind: z.enum(kinds),
  category: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .transform((value) => value.replace(/\s+/g, " ")),
  description: z.string().trim().max(500),
  currency: z.enum(currencies),
  entry_date: z.iso.date(),
  amount: z
    .string()
    .regex(/^\d{1,10}(?:\.\d{1,2})?$/)
    .transform((value) => {
      const [whole, fraction = ""] = value.split(".");
      return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    })
    .pipe(z.number().positive()),
});
const target = z.object({ id: z.uuid(), updated_at: z.iso.datetime({ offset: true }) });
const change = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), values }),
  target.extend({ action: z.literal("edit"), values }),
  target.extend({ action: z.literal("delete") }),
]);

export async function changeMoney(input: unknown) {
  const userId = await requireCurrentUserId();
  const parsed = change.safeParse(input);
  if (!parsed.success) return "Check the category, date and positive amount with up to two decimal places.";
  const command = parsed.data;
  const db = await createClient();
  const table = db.from("money_entries");

  if (command.action === "delete") {
    const { error } = await table
      .delete()
      .eq("user_id", userId)
      .eq("id", command.id)
      .eq("updated_at", command.updated_at)
      .select("id")
      .single();
    if (error) return "Could not delete this entry. Refresh to check for changes.";
  } else {
    const { amount, ...rest } = command.values;
    const row = {
      ...rest,
      amount_minor: amount,
      entry_date: rest.kind === "budget" ? rest.entry_date.slice(0, 7) + "-01" : rest.entry_date,
    };
    const mutation =
      command.action === "create"
        ? table.insert({ ...row, user_id: userId })
        : table.update(row).eq("user_id", userId).eq("id", command.id).eq("updated_at", command.updated_at);
    const { error } = await mutation.select("id").single();
    if (error?.code === "23505") return "This category already has a budget for that month. Edit it instead.";
    if (error) return "Could not save this entry. Check for changes in another tab.";
  }
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard/default");
  return null;
}
