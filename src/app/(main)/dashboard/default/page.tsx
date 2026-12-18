import type { Metadata } from "next";

import { readEvents } from "../calendar/_components/events-data";
import { summarize } from "../finance/_components/money";
import { readMoney } from "../finance/_components/records";
import { readProjects, readTasks } from "../tasks/_components/records";
import { Tasks } from "../tasks/_components/tasks";

export const metadata: Metadata = { title: "Today | My Vault" };

export default async function Page() {
  const [tasks, projects, events, entries] = await Promise.all([
    readTasks(),
    readProjects(),
    readEvents(true),
    readMoney(),
  ]);
  const totals = entries ? summarize(entries) : null;
  return <Tasks data={tasks} projects={projects} events={events} totals={totals} today />;
}
