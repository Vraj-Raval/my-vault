import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

export const fields = z.object({
  title: z.string().trim().min(1).max(250),
  description: z.string().trim().max(5000).nullable(),
  priority: z.enum(["low", "normal", "high"]),
  status: z.enum(["open", "in_progress", "done"]),
  due_at: z.iso.datetime({ offset: true }).nullable(),
  project_id: z.uuid().nullable(),
  recurrence: z.enum(["none", "daily", "weekly", "monthly"]),
  repeat_zone: z.string().min(1).max(100),
});

const project = z.object({ id: z.uuid(), name: z.string(), updated_at: z.string() });
export type Project = z.infer<typeof project>;

export async function readProjects(): Promise<Project[] | null> {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const projects: Project[] = [];
  while (true) {
    const { data, error } = await db
      .from("projects")
      .select("id,name,updated_at")
      .eq("user_id", userId)
      .order("name")
      .range(projects.length, projects.length + 499);
    const page = project.array().safeParse(data);
    if (error || !page.success) return null;
    projects.push(...page.data);
    if (page.data.length < 500) return projects;
  }
}

const record = fields.extend({
  completed_at: z.string().nullable().default(null),
  id: z.uuid(),
  updated_at: z.string(),
  project_id: fields.shape.project_id.default(null),
  recurrence: fields.shape.recurrence.default("none"),
  repeat_zone: fields.shape.repeat_zone.default("UTC"),
});
export type TaskRecord = z.infer<typeof record>;

export async function readTasks(): Promise<TaskRecord[] | null> {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const tasks: TaskRecord[] = [];
  while (true) {
    const { data, error } = await db
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("id")
      .range(tasks.length, tasks.length + 499);
    const page = record.array().safeParse(data);
    if (error || !page.success) return null;
    tasks.push(...page.data);
    if (page.data.length < 500) return tasks;
  }
}
