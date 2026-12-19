import Link from "next/link";

import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

import { dateKey, monday, shift, version } from "../_components/personal-records";
import { RecentNotesCard } from "../_components/recent-notes-card";
import { readEvents } from "../calendar/_components/events-data";
import { readMoney } from "../finance/_components/records";
import { readTargets } from "../goals/_components/records";
import { checkDay } from "../habits/_components/actions";
import { readHabits } from "../habits/_components/records";
import { readRenewalDates } from "../life-admin/_components/records";
import { readRideReminders } from "../my-ride/_components/records";
import { readRecentNotes } from "../notes/_components/records";
import { readProjects, readTasks } from "../tasks/_components/records";
import { Tasks } from "../tasks/_components/tasks";
import type { DailyTotal } from "./_components/performance-overview";

export const metadata: Metadata = { title: "Today | My Vault" };

export default async function Page() {
  const day = dateKey();
  const [tasks, projects, events, entries, targets, rides, renewals, habits, notes] = await Promise.all([
    readTasks(),
    readProjects(),
    readEvents(true),
    readMoney(),
    readTargets(),
    readRideReminders(),
    readRenewalDates(),
    readHabits(monday(day)),
    readRecentNotes(),
  ]);
  const since = shift(day, -92);
  const byDay = new Map<string, DailyTotal>();
  for (const entry of entries ?? []) {
    if (entry.kind === "budget" || entry.entry_date < since) continue;
    const key = entry.entry_date + entry.currency;
    const row = byDay.get(key) ?? { date: entry.entry_date, currency: entry.currency, income: 0, expense: 0 };
    row[entry.kind] += entry.amount_minor;
    byDay.set(key, row);
  }
  const checked = habits?.filter((habit) => habit.days.some((check) => check.check_date === day)).length ?? 0;
  return (
    <Tasks
      data={tasks}
      projects={projects}
      events={events}
      targets={targets}
      rides={rides}
      renewals={renewals}
      daily={entries ? Array.from(byDay.values()) : null}
      notes={<RecentNotesCard compact notes={notes} />}
      habitCount={habits ? { checked, total: habits.length } : undefined}
      routines={
        !habits ? (
          <p role="alert">Could not load routines.</p>
        ) : habits.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Daily habits</CardTitle>
              <CardDescription>Set a weekly target and check in here.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/habits?edit=new">Add habit</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Daily check-in</CardTitle>
              <CardDescription>
                {checked} of {habits.length} checked in today
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Progress aria-label="Daily habit completion" value={(100 * checked) / habits.length} />
              {habits.map((habit) => {
                const check = habit.days.find((item) => item.check_date === day);
                return (
                  <form
                    key={habit.id}
                    action={checkDay.bind(null, habit.id, day, check ? version(check) : null)}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span className="min-w-0 flex-1 wrap-anywhere">
                      {habit.title}{" "}
                      <span className="text-muted-foreground text-xs">
                        {habit.days.length}/{habit.target} this week
                      </span>
                    </span>
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      aria-pressed={!!check}
                      aria-label={(check ? "Undo check-in for " : "Check in for ") + habit.title}
                    >
                      {check ? "Undo check-in" : "Check in"}
                    </Button>
                  </form>
                );
              })}
              <Link href="/dashboard/habits" className="text-sm underline">
                View habit history
              </Link>
            </CardContent>
          </Card>
        )
      }
      today
    />
  );
}
