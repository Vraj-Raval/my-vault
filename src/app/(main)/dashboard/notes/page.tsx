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
      <header className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <p className="vault-kicker">Workspace</p>
          <h1 className="font-semibold text-3xl tracking-tight">Notes</h1>
        </div>
        {notes && (
          <div className="flex items-center gap-5 text-muted-foreground text-sm">
            <span>
              <strong className="text-foreground">{notes.length}</strong> notes
            </span>
            <span>
              <strong className="text-foreground">{new Set(notes.flatMap((note) => note.tags)).size}</strong> tags
            </span>
            <span>
              <strong className="text-foreground">
                {notes.filter((note) => note.task_id || note.project_id || note.event_id).length}
              </strong>{" "}
              linked
            </span>
          </div>
        )}
      </header>
      <RecentNotesCard notes={notes} groups={groups} />
    </div>
  );
}
