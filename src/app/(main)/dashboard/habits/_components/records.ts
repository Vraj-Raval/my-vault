import { z } from "zod";

import { dateKey, readRows, shift } from "../../_components/personal-records";

export const habitFields = z.object({
  title: z.string().trim().min(1).max(180),
  target: z.int().min(1).max(7),
  routine: z.string().trim().max(1000),
});
export const checkFields = z.object({ habit_id: z.uuid(), check_date: z.iso.date() });
const keys = { id: z.uuid(), updated_at: z.string() };

export async function readHabits(week: string) {
  const [habits, checks] = await Promise.all([
    readRows("habits", habitFields.extend({ ...keys, created_at: z.string() })),
    readRows("habit_checks", checkFields.extend(keys), week),
  ]);
  if (!habits || !checks) return null;
  const end = shift(week, 7);
  return habits
    .filter((habit) => dateKey(new Date(habit.created_at)) < end || checks.some((check) => check.habit_id === habit.id))
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((habit) => ({
      ...habit,
      days: checks.filter((check) => check.habit_id === habit.id),
    }));
}
