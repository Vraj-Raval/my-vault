import type { Metadata } from "next";

import { RecentNotesCard } from "../_components/recent-notes-card";
import { readEvents } from "../calendar/_components/events-data";
import { readProjects, readTasks } from "../tasks/_components/records";
import { readNotes } from "./_components/records";

export const metadata: Metadata = { title: "Notes | My Vault" };

export default async function Page() {
  const [notes, projects, tasks, events] = await Promise.all([readNotes(), readProjects(), readTasks(), readEvents()]);
  const groups = [
    {
      key: "project_id",
      label: "Project",
      items: projects?.map(({ id, name }) => ({ id, name, url: `/dashboard/tasks#project-${id}` })),
    },
    {
      key: "task_id",
      label: "Task",
      items: tasks?.map(({ id, title }) => ({ id, name: title, url: `/dashboard/tasks#task-${id}` })),
    },
    {
      key: "event_id",
      label: "Event",
      items: events?.map(({ id, title }) => ({ id, name: title, url: `/dashboard/calendar?event=${id}` })),
    },
  ] as const;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-semibold text-2xl tracking-tight">Notes</h1>
      <RecentNotesCard notes={notes} groups={groups} />
    </div>
  );
}
