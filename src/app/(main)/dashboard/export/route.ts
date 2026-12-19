import { createClient } from "@/lib/supabase/server";
import { getCurrentUserId } from "@/server/auth";

import { tables } from "../backup/sections";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) return new Response("Sign in to export your data.", { status: 401 });

  const db = await createClient();
  const archive: Record<(typeof tables)[number], unknown[]> = {
    tasks: [],
    notes: [],
    projects: [],
    events: [],
    money_entries: [],
    goals: [],
    applications: [],
    ride_entries: [],
    renewals: [],
    habits: [],
    habit_checks: [],
    learning_items: [],
    weekly_reviews: [],
  };
  for (const table of tables) {
    const rows = archive[table];
    let cursor: string | undefined;
    while (true) {
      const query = db.from(table).select("*").eq("user_id", userId).order("id").limit(500);
      if (cursor) query.gt("id", cursor);
      const { data, error } = await query;
      if (error) return new Response("Export failed. Please retry.", { status: 503 });
      if (!data.length) break;
      rows.push(...data);
      cursor = data[data.length - 1].id;
    }
  }

  const exportedAt = new Date().toISOString();
  return Response.json(
    { version: 10, exportedAt, ...archive },
    {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="my-vault-${exportedAt.slice(0, 10)}.json"`,
      },
    },
  );
}
