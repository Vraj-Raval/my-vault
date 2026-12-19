import { z } from "zod";

import { readRows } from "../../_components/personal-records";

export const kinds = ["Book", "Course", "Skill"] as const;
export const learningFields = z.object({
  title: z.string().trim().min(1).max(180),
  kind: z.enum(kinds),
  progress: z.int().min(0).max(100),
  next_step: z.string().trim().max(1000),
  note_id: z.uuid().nullable(),
});

export function readLearning() {
  return readRows("learning_items", learningFields.extend({ id: z.uuid(), updated_at: z.string() }));
}
