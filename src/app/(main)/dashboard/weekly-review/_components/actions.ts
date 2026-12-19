"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { monday, type Version, writeRow } from "../../_components/personal-records";
import { reviewFields } from "./records";

const path = "/dashboard/weekly-review";

export async function saveReview(week: string, previous: Version | null, form: FormData) {
  const destination = path + "?week=" + monday(week);
  const parsed = reviewFields.safeParse({
    week_start: monday(week),
    reflection: form.get("reflection"),
    priorities: form.get("priorities"),
  });
  const remove = previous && form.get("action") === "delete";
  if (!remove && !parsed.success) redirect(destination + "&error=input");
  const saved = await writeRow("weekly_reviews", previous, remove ? null : (parsed.data ?? null));
  if (!saved) redirect(destination + "&error=save");
  revalidatePath(path);
  redirect(destination + (remove ? "&deleted=1" : "&saved=1"));
}
