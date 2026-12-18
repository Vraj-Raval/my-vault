import type { Metadata } from "next";

import { readTasks } from "../tasks/_components/records";
import { Calendar } from "./_components/calendar";
import { readEvents } from "./_components/events-data";

export const metadata: Metadata = { title: "Calendar | My Vault" };

export default async function Page({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event } = await searchParams;
  const [events, tasks] = await Promise.all([readEvents(), readTasks()]);
  const deadlines = tasks?.flatMap((task) =>
    task.due_at && task.status !== "done" ? [{ id: task.id, title: task.title, start: task.due_at }] : [],
  );
  return <Calendar key={event} selectedId={event} records={events} deadlines={deadlines} />;
}
