"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { type Version, writeRow } from "../../_components/personal-records";
import { learningFields } from "./records";

const path = "/dashboard/learning";

export async function saveLearning(previous: Version | null, form: FormData) {
  const destination = path;
  const parsed = learningFields.safeParse({
    title: form.get("title"),
    kind: form.get("kind"),
    progress: Number(form.get("progress")),
    next_step: form.get("next_step"),
    note_id: form.get("note_id") || null,
  });
  const remove = previous && form.get("action") === "delete";
  if (!remove && !parsed.success) redirect(destination + "?error=input");
  const saved = await writeRow("learning_items", previous, remove ? null : (parsed.data ?? null));
  if (!saved) redirect(destination + "?error=save");
  revalidatePath(path);
  redirect(destination);
}
