import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { currencies } from "../../finance/_components/money";

const amount = z.int().min(0).max(999999999999);
export const goalFields = z.object({
  title: z.string().trim().min(1).max(250),
  kind: z.enum(["goal", "wish"]),
  target_date: z.iso.date().nullable(),
  task_id: z.uuid().nullable(),
  currency: z.enum(currencies),
  target_minor: amount.positive().nullable(),
  saved_minor: amount,
  milestones: z.array(z.object({ title: z.string().trim().min(1).max(250), done: z.boolean() })).max(100),
  done: z.boolean(),
});

const record = goalFields.extend({ id: z.uuid(), updated_at: z.string() });
type Goal = z.infer<typeof record>;

export async function readGoals() {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const goals: Goal[] = [];
  while (true) {
    const { data, error } = await db
      .from("goals")
      .select("*")
      .eq("user_id", userId)
      .order("target_date", { nullsFirst: false })
      .order("id")
      .range(goals.length, goals.length + 499);
    const page = record.array().safeParse(data);
    if (error || !page.success) return null;
    goals.push(...page.data);
    if (page.data.length < 500) return goals;
  }
}

export async function readTargets() {
  const goals = await readGoals();
  return goals?.flatMap((goal) =>
    goal.target_date && !goal.done ? [{ id: goal.id, title: goal.title, start: goal.target_date }] : [],
  );
}
