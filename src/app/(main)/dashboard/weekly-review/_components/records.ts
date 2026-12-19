import { z } from "zod";

import { readRows } from "../../_components/personal-records";

export const reviewFields = z.object({
  week_start: z.iso.date(),
  reflection: z.string().trim().max(5000),
  priorities: z.string().trim().max(3000),
});

export function readReview(week: string) {
  return readRows("weekly_reviews", reviewFields.extend({ id: z.uuid(), updated_at: z.string() }), week);
}
