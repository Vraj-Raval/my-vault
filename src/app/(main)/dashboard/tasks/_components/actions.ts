"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

import { fields } from "./records";

const target = z.object({ id: z.uuid(), updated_at: z.iso.datetime({ offset: true }) });
const change = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), values: fields }),
  target.extend({ action: z.literal("edit"), values: fields }),
  target.extend({ action: z.literal("delete") }),
]);

export async function changeTask(input: unknown) {
  const userId = await requireCurrentUserId();
  const parsed = change.safeParse(input);
  if (!parsed.success) return "Check the task title, due date and details.";
  const command = parsed.data;
  if (command.action !== "delete" && command.values.recurrence !== "none" && !command.values.due_at) {
    return "Choose a due date and time for a repeating task.";
  }
  const db = await createClient();
  const tasks = db.from("tasks");
  const failure = "Could not save the change. Refresh the page and try again.";

  if (command.action === "create") {
    const { error } = await tasks.insert({
      ...command.values,
      user_id: userId,
      completed_at: command.values.status === "done" ? new Date().toISOString() : null,
    });
    if (error) return failure;
  } else {
    const { data: current } = await tasks.select("completed_at").eq("user_id", userId).eq("id", command.id).single();
    if (!current) return failure;

    const mutation =
      command.action === "delete"
        ? tasks.delete()
        : tasks.update({
            ...command.values,
            completed_at: command.values.status === "done" ? (current.completed_at ?? new Date().toISOString()) : null,
          });
    const { error } = await mutation
      .eq("user_id", userId)
      .eq("id", command.id)
      .eq("updated_at", command.updated_at)
      .select("id")
      .single();
    if (error) return failure;
  }

  revalidatePath("/dashboard/calendar");
  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard/default");
  return null;
}

const name = z.string().trim().min(1).max(100);
const projectChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), name }),
  target.extend({ action: z.literal("rename"), name }),
  target.extend({ action: z.literal("delete") }),
]);

export async function changeProject(input: unknown) {
  const userId = await requireCurrentUserId();
  const parsed = projectChange.safeParse(input);
  if (!parsed.success) return "Enter a project name of up to 100 characters.";
  const command = parsed.data;
  const db = await createClient();
  const projects = db.from("projects");
  const result =
    command.action === "create"
      ? await projects.insert({ user_id: userId, name: command.name }).select("id").single()
      : await (command.action === "delete" ? projects.delete() : projects.update({ name: command.name }))
          .eq("user_id", userId)
          .eq("id", command.id)
          .eq("updated_at", command.updated_at)
          .select("id")
          .single();
  if (result.error?.code === "23505") return "A project with that name already exists.";
  if (result.error) return "Could not update projects. Refresh and try again.";
  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard/default");
  return null;
}
