import { revalidatePath } from "next/cache";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUserId } from "@/server/auth";

import { eventFields } from "../../calendar/_components/events-data";
import { applicationFields } from "../../career/_components/records";
import { currencies, kinds } from "../../finance/_components/money";
import { goalFields } from "../../goals/_components/records";
import { checkFields, habitFields } from "../../habits/_components/records";
import { learningFields } from "../../learning/_components/records";
import { renewalFields } from "../../life-admin/_components/records";
import { rideFields } from "../../my-ride/_components/records";
import { fields } from "../../tasks/_components/records";
import { reviewFields } from "../../weekly-review/_components/records";
import { tables } from "../sections";

const timestamp = z.iso.datetime({ offset: true });
const base = z.object({ id: z.uuid(), user_id: z.uuid(), created_at: timestamp, updated_at: timestamp });
const link = z.uuid().nullable();
const schema = z.object({
  version: z.int().min(1).max(10),
  exportedAt: timestamp,
  projects: base
    .extend({ name: z.string().trim().min(1).max(100) })
    .array()
    .optional(),
  tasks: base
    .extend({
      ...fields.shape,
      completed_at: timestamp.nullable(),
      project_id: link.default(null),
      recurrence: fields.shape.recurrence.default("none"),
      repeat_zone: fields.shape.repeat_zone.default("UTC"),
      repeat_day: z.int().min(1).max(31).nullable().default(null),
    })
    .array(),
  events: base.extend(eventFields.shape).array().optional(),
  notes: base
    .extend({
      title: fields.shape.title,
      content: z.string().max(50000),
      tags: z.array(z.string().max(500)),
      task_id: link.default(null),
      event_id: link.default(null),
      project_id: link.default(null),
    })
    .array(),
  habits: base.extend(habitFields.shape).array().optional(),
  habit_checks: base.extend(checkFields.shape).array().optional(),
  learning_items: base.extend(learningFields.shape).array().optional(),
  weekly_reviews: base.extend(reviewFields.shape).array().optional(),
  renewals: base.extend(renewalFields.shape).array().optional(),
  ride_entries: base.extend(rideFields.shape).array().optional(),
  applications: base.extend(applicationFields.shape).array().optional(),
  goals: base.extend(goalFields.shape).array().optional(),
  money_entries: base
    .extend({
      kind: z.enum(kinds),
      amount_minor: z.int().positive().max(999999999999),
      category: z.string().trim().min(1).max(80),
      description: z.string().max(500),
      currency: z.enum(currencies),
      entry_date: z.iso.date(),
    })
    .array()
    .optional(),
});

function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (request.headers.get("content-type") !== "application/json") return fail("Choose a JSON file.");
  const userId = await getCurrentUserId();
  if (!userId) return fail("Sign in to restore a backup.", 401);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > 10 * 1024 * 1024) return fail("The maximum backup size is 10 MB.", 413);
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return fail("This file is not valid JSON.");
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("Choose an intact My Vault JSON export, versions 1-10.");
  const data = parsed.data;
  if (
    (data.version >= 2 && !data.projects) ||
    (data.version >= 3 && !data.events) ||
    (data.version >= 4 && !data.money_entries) ||
    (data.version >= 6 && !data.goals) ||
    (data.version >= 7 && !data.applications) ||
    (data.version >= 8 && !data.ride_entries) ||
    (data.version >= 9 && !data.renewals) ||
    (data.version >= 10 && (!data.habits || !data.habit_checks || !data.learning_items || !data.weekly_reviews))
  )
    return fail("The backup is missing a section.");
  const archive = {
    projects: [],
    events: [],
    money_entries: [],
    goals: [],
    applications: [],
    ride_entries: [],
    renewals: [],
    habits: [],
    habit_checks: [],
    learning_items: [],
    weekly_reviews: [],
    ...data,
    version: 10,
  };
  const counts: Record<string, number> = {};
  for (const table of tables) {
    const rows = archive[table];
    if (rows.some((row) => row.user_id !== userId)) return fail("This backup belongs to another account.", 403);
    if (new Set(rows.map((row) => row.id)).size !== rows.length) return fail("Duplicate record IDs in backup.");
    counts[table] = rows.length;
  }
  if (request.headers.get("x-vault-restore") !== "confirm") {
    return Response.json({ counts, exportedAt: data.exportedAt });
  }
  const db = await createClient();
  const { data: added, error } = await db.rpc("restore_vault_v10", { archive });
  if (error)
    return fail(
      "Restore failed. Check for missing links, duplicate dates, bike profiles, project names or budgets.",
      409,
    );
  revalidatePath("/dashboard", "layout");
  return Response.json({ added });
}
