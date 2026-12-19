import Link from "next/link";

import { format, parseISO } from "date-fns";
import type { Metadata } from "next";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { dateKey, monday, shift, version } from "../_components/personal-records";
import { readEvents } from "../calendar/_components/events-data";
import { currencies, money } from "../finance/_components/money";
import { readMoney } from "../finance/_components/records";
import { readTargets } from "../goals/_components/records";
import { readHabits } from "../habits/_components/records";
import { readRenewalDates } from "../life-admin/_components/records";
import { readRideReminders } from "../my-ride/_components/records";
import { readTasks } from "../tasks/_components/records";
import { saveReview } from "./_components/actions";
import { readReview } from "./_components/records";

export const metadata: Metadata = { title: "Weekly Review | My Vault" };
type Params = { week?: string; saved?: string; deleted?: string; error?: string };
const path = "/dashboard/weekly-review";

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const now = new Date();
  const today = dateKey(now);
  const requested = monday(params.week);
  const week = requested > today ? monday(today) : requested;
  const previous = shift(week, -7);
  const next = shift(week, 7);
  const end = shift(next, 7);
  const [reviews, prior, tasks, events, entries, habits, renewals, goals, rides] = await Promise.all([
    readReview(week),
    readReview(previous),
    readTasks(),
    readEvents(),
    readMoney(),
    readHabits(week),
    readRenewalDates(),
    readTargets(),
    readRideReminders(),
  ]);
  const review = reviews?.[0];
  const inWeek = (date: string) => date >= week && date < next;
  const completed = tasks?.filter(
    (task) => task.status === "done" && task.completed_at && inWeek(dateKey(new Date(task.completed_at))),
  );
  const cutoff = Math.min(now.getTime(), Date.parse(next + "T00:00:00+05:30"));
  const overdue = tasks
    ?.filter((task) => task.status !== "done" && task.due_at && Date.parse(task.due_at) < cutoff)
    .sort((a, b) => Date.parse(a.due_at ?? "") - Date.parse(b.due_at ?? ""));
  const expenses = entries?.filter((entry) => entry.kind === "expense" && inWeek(entry.entry_date));
  const calendar = [
    ...(tasks ?? []).flatMap((task) =>
      task.due_at && task.status !== "done"
        ? [
            {
              id: task.id,
              title: "Task / " + task.title,
              date: dateKey(new Date(task.due_at)),
              url: "/dashboard/tasks#task-" + task.id,
            },
          ]
        : [],
    ),
    ...(goals ?? []).map((item) => ({
      id: item.id,
      title: "Goal / " + item.title,
      date: item.start,
      url: "/dashboard/goals#goal-" + item.id,
    })),
    ...(rides ?? []).flatMap((item) =>
      item.start
        ? [
            {
              id: item.id,
              title: "My Ride / " + item.title,
              date: item.start,
              url: "/dashboard/my-ride?edit=" + item.id,
            },
          ]
        : [],
    ),
    ...(events ?? []).map((event) => ({
      id: event.id,
      title: event.title,
      date: dateKey(new Date(event.starts_at)),
      url: "/dashboard/calendar?event=" + event.id,
    })),
    ...(renewals ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      date: item.start,
      url: "/dashboard/life-admin#renewal-" + item.id,
    })),
  ]
    .filter((item) => item.date >= next && item.date < end)
    .sort((a, b) => a.date.localeCompare(b.date));
  const range = (start: string) =>
    format(parseISO(start), "d MMM") + " - " + format(parseISO(shift(start, 6)), "d MMM yyyy");
  const groups = [
    { title: "Completed this week", rows: completed },
    { title: "Still open past deadline", rows: overdue },
  ];

  return (
    <section className="flex flex-col gap-4">
      <header className="vault-feature flex flex-wrap items-center justify-between gap-4 rounded-xl p-6 md:p-8">
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-widest">Reflection</p>
          <h1 className="font-semibold text-3xl tracking-tight">Weekly Review</h1>
          <p className="mt-1 text-sm">{range(week)} / IST</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={"?week=" + previous}>Previous week</Link>
          </Button>
          {next <= today && (
            <>
              <Button variant="outline" size="sm" asChild>
                <Link href={"?week=" + next}>Next week</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href={path}>This week</Link>
              </Button>
            </>
          )}
        </div>
      </header>
      {params.error && (
        <Alert variant="destructive">
          <AlertDescription>Could not save the review. Check for changes in another tab and retry.</AlertDescription>
        </Alert>
      )}
      {(Boolean(params.saved) || Boolean(params.deleted)) && (
        <p role="status">{params.saved ? "Review saved." : "Review deleted."}</p>
      )}
      {!prior && <p role="alert">Last week's priorities could not be loaded.</p>}
      {prior?.[0]?.priorities && (
        <Card>
          <CardHeader>
            <CardTitle>Priorities set last week</CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-wrap wrap-anywhere">{prior[0].priorities}</CardContent>
        </Card>
      )}
      <div className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 xl:grid-cols-4 [&_[data-slot=card]]:rounded-none [&_[data-slot=card-title]]:text-2xl">
        {groups.map(({ title, rows }) => (
          <Card key={title} className="min-w-0">
            <CardHeader>
              <CardDescription>{title}</CardDescription>
              <CardTitle>{rows?.length ?? "Unavailable"}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              {rows?.slice(0, 5).map((task) => (
                <Link key={task.id} className="wrap-anywhere hover:underline" href={"/dashboard/tasks#task-" + task.id}>
                  {task.title}
                </Link>
              ))}
              {rows && rows.length > 5 && (
                <Link href="/dashboard/tasks" className="underline">
                  View tasks
                </Link>
              )}
            </CardContent>
          </Card>
        ))}
        <Card>
          <CardHeader>
            <CardDescription>Spending</CardDescription>
            <CardTitle>{expenses ? expenses.length + " expenses" : "Unavailable"}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm tabular-nums">
            {currencies.map((currency) => {
              const total = expenses?.reduce((sum, row) => sum + (row.currency === currency ? row.amount_minor : 0), 0);
              return total ? (
                <p key={currency}>
                  {currency} / {money(total, currency)}
                </p>
              ) : null;
            })}
            <Link href="/dashboard/finance" className="underline">
              Open Money
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Habit targets reached</CardDescription>
            <CardTitle>
              {habits
                ? habits.filter((habit) => habit.days.length >= habit.target).length + " of " + habits.length
                : "Unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {habits && <p>{habits.reduce((sum, habit) => sum + habit.days.length, 0)} check-ins</p>}
            <Link className="underline" href={"/dashboard/habits?week=" + week}>
              View routines
            </Link>
          </CardContent>
        </Card>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Reflection and priorities</CardTitle>
            <CardDescription>Priorities appear in the review for {range(next)}.</CardDescription>
          </CardHeader>
          <CardContent>
            {reviews ? (
              <form
                key={week + (review?.updated_at ?? "")}
                action={saveReview.bind(null, week, review ? version(review) : null)}
              >
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="reflection">What went well? What would you change?</FieldLabel>
                    <Textarea
                      className="min-h-32"
                      id="reflection"
                      name="reflection"
                      maxLength={5000}
                      defaultValue={review?.reflection}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="priorities">Next week's priorities</FieldLabel>
                    <Textarea
                      className="min-h-28"
                      id="priorities"
                      name="priorities"
                      maxLength={3000}
                      defaultValue={review?.priorities}
                    />
                  </Field>
                  <Field orientation="horizontal" className="flex-wrap">
                    <Button type="submit">Save review</Button>
                    {review && (
                      <details>
                        <summary className="cursor-pointer text-destructive text-sm">Delete review</summary>
                        <Button variant="destructive" type="submit" name="action" value="delete">
                          Confirm deletion
                        </Button>
                      </details>
                    )}
                  </Field>
                </FieldGroup>
              </form>
            ) : (
              <p role="alert">Could not load your review. Refresh to retry.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Next week's calendar</CardTitle>
            <CardDescription>{range(next)}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {(!events || !renewals || !tasks || !goals || !rides) && (
              <p role="alert">Some calendar items could not be loaded.</p>
            )}
            {events && renewals && tasks && goals && rides && !calendar.length && <p>No calendar items scheduled.</p>}
            {calendar.map((item) => (
              <Link
                key={item.id}
                href={item.url}
                className="grid grid-cols-[5rem_1fr] gap-2 border-l-2 border-primary/40 pl-3 py-1 wrap-anywhere hover:underline"
              >
                <time className="text-muted-foreground" dateTime={item.date}>
                  {format(parseISO(item.date), "EEE d MMM")}
                </time>{" "}
                {item.title}
              </Link>
            ))}
            <Link href="/dashboard/calendar" className="underline">
              Open calendar
            </Link>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
