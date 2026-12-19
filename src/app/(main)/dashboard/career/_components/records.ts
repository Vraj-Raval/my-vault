import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { requireCurrentUserId } from "@/server/auth";

export const stages = ["Saved", "Applied", "Interview", "Offer", "Accepted", "Rejected", "Withdrawn"] as const;

export const applicationFields = z.object({
  company: z.string().trim().min(1).max(150),
  position: z.string().trim().min(1).max(150),
  stage: z.enum(stages),
  applied_on: z.iso.date().nullable(),
  contact: z.string().trim().max(250),
  resume: z.string().trim().max(1000),
  notes: z.string().trim().max(5000),
  task_id: z.uuid().nullable(),
  event_id: z.uuid().nullable(),
});

const record = applicationFields.extend({ id: z.uuid(), updated_at: z.string() });
type Application = z.infer<typeof record>;

export async function readApplications() {
  const userId = await requireCurrentUserId();
  const db = await createClient();
  const applications: Application[] = [];
  while (true) {
    const { data, error } = await db
      .from("applications")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .order("id")
      .range(applications.length, applications.length + 499);
    const page = record.array().safeParse(data);
    if (error || !page.success) return null;
    applications.push(...page.data);
    if (page.data.length < 500) return applications;
  }
}
