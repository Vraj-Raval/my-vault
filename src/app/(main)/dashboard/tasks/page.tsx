import type { Metadata } from "next";

import { readProjects, readTasks } from "./_components/records";
import { Tasks } from "./_components/tasks";

export const metadata: Metadata = { title: "Tasks | My Vault" };

export default async function Page() {
  const [tasks, projects] = await Promise.all([readTasks(), readProjects()]);
  return <Tasks data={tasks} projects={projects} />;
}
