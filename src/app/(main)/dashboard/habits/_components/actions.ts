"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { dateKey, monday, type Version, writeRow } from "../../_components/personal-records";
import { checkFields, habitFields } from "./records";

const path = "/dashboard/habits";

export async function saveHabit(week: string, previous: Version | null, form: FormData) {
  const destination = path + "?week=" + monday(week);
  const parsed = habitFields.safeParse({
    title: form.get("title"),
    routine: form.get("routine"),
    target: Number(form.get("target")),
  });
  const remove = previous && form.get("action") === "delete";
  if (!remove && !parsed.success) redirect(destination + "&error=input");
  const saved = await writeRow("habits", previous, remove ? null : (parsed.data ?? null));
  if (!saved) redirect(destination + "&error=save");
  revalidatePath(path);
  revalidatePath("/dashboard/default");
  revalidatePath("/dashboard/weekly-review");
  redirect(destination);
}

export async function checkDay(habit: string, date: string, previous: Version | null) {
  const parsed = checkFields.safeParse({ habit_id: habit, check_date: date });
  if (!parsed.success || date > dateKey()) redirect(path + "?error=input");
  const saved = await writeRow("habit_checks", previous, previous ? null : parsed.data);
  if (!saved) redirect(path + "?week=" + monday(date) + "&error=save");
  revalidatePath(path);
  revalidatePath("/dashboard/default");
  revalidatePath("/dashboard/weekly-review");
}
