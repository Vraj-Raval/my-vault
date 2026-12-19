import Link from "next/link";

import { format, parseISO } from "date-fns";
import { ListChecks, Plus } from "lucide-react";
import type { Metadata } from "next";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";

import { dateKey, monday, shift, version } from "../_components/personal-records";
import { checkDay, saveHabit } from "./_components/actions";
import { readHabits } from "./_components/records";

export const metadata: Metadata = { title: "Habits & Routines | My Vault" };
type Params = { week?: string; edit?: string; error?: string; q?: string };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const today = dateKey();
  const requested = monday(params.week);
  const week = requested > today ? monday(today) : requested;
  const days = Array.from({ length: 7 }, (_, index) => shift(week, index));
  const habits = await readHabits(week);
  if (!habits) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Could not load habit history. Refresh to retry.</AlertDescription>
      </Alert>
    );
  }
  const current = habits.find((item) => item.id === params.edit);
  const editing = current || params.edit === "new";
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const matches = habits.filter((item) =>
    [item.title, item.routine].some((s) => s.toLowerCase().includes(q.toLowerCase())),
  );
  const url = "?week=" + week;
  const met = habits.filter((habit) => habit.days.length >= habit.target).length;

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <ListChecks className="size-5" aria-hidden />
          </div>
          <div>
            <p className="vault-kicker">Weekly tracker</p>
            <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">Habits &amp; Routines</h1>
          </div>
        </div>
        {!editing && (
          <Button asChild>
            <Link href="?edit=new">Add habit</Link>
          </Button>
        )}
      </header>
      {params.error && (
        <Alert variant="destructive">
          <AlertDescription>
            {params.error === "input"
              ? "Check the habit name and date."
              : "Check for changes in another tab and retry."}
          </AlertDescription>
        </Alert>
      )}
      {editing ? (
        <Card className="vault-editor">
          <CardHeader>
            <CardTitle>{current ? "Edit habit" : "New habit"}</CardTitle>
            <CardDescription>Set a weekly target. Daily habits use seven days.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={saveHabit.bind(null, week, current ? version(current) : null)}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="title">Habit</FieldLabel>
                  <Input id="title" name="title" required maxLength={180} defaultValue={current?.title} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="target">Days per week</FieldLabel>
                  <NativeSelect id="target" name="target" defaultValue={current?.target ?? 7}>
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <NativeSelectOption key={n} value={n}>
                        {n}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="routine">Routine or cue</FieldLabel>
                  <Textarea
                    id="routine"
                    name="routine"
                    maxLength={1000}
                    defaultValue={current?.routine}
                    placeholder="After breakfast, go for a 20-minute walk."
                  />
                </Field>
                <Field orientation="horizontal" className="flex-wrap">
                  <Button type="submit">Save habit</Button>
                  <Button variant="outline" asChild>
                    <Link href={url}>Cancel</Link>
                  </Button>
                  {current && (
                    <details>
                      <summary className="cursor-pointer text-destructive text-sm">Delete habit</summary>
                      <Button type="submit" variant="destructive" name="action" value="delete" formNoValidate>
                        Delete habit and history
                      </Button>
                    </details>
                  )}
                </Field>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="vault-feature grid items-center gap-4 md:grid-cols-2">
            <CardHeader>
              <CardTitle>
                {format(parseISO(week), "d MMM")} - {format(parseISO(days[6]), "d MMM yyyy")}
              </CardTitle>
              <CardDescription>
                {met} of {habits.length} weekly targets reached. Select a day to check in or undo. Dates use IST.
                History uses current targets.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2">
              <div className="mb-2 grid w-full grid-cols-7 gap-2">
                {days.map((day) => {
                  const count = habits.filter((habit) => habit.days.some((entry) => entry.check_date === day)).length;
                  return (
                    <div key={day} className="flex flex-col items-center gap-1 text-xs">
                      <span className="flex h-12 w-3 items-end overflow-hidden rounded-full bg-current/15">
                        <span
                          className="w-full rounded-full bg-current"
                          style={{ height: (100 * count) / Math.max(1, habits.length) + "%" }}
                        />
                      </span>
                      <span>{format(parseISO(day), "EEE")}</span>
                      <span>{day > today ? "-" : count}</span>
                    </div>
                  );
                })}
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href={"?week=" + shift(week, -7)}>Previous week</Link>
              </Button>
              {week !== monday(today) && (
                <>
                  <Button asChild variant="outline" size="sm">
                    <Link href={"?week=" + shift(week, 7)}>Next week</Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/dashboard/habits">This week</Link>
                  </Button>
                </>
              )}
              <Button variant="ghost" size="sm" asChild>
                <Link href={"/dashboard/weekly-review" + url}>Weekly review</Link>
              </Button>
            </CardContent>
          </Card>
          {habits.length > 0 && (
            <form action="/dashboard/habits">
              <input type="hidden" name="week" value={week} />
              <FieldGroup className="flex-row gap-2">
                <Field>
                  <Input
                    name="q"
                    type="search"
                    aria-label="Search habits"
                    placeholder="Search habits"
                    defaultValue={q}
                  />
                </Field>
                <Button type="submit" variant="outline">
                  Search
                </Button>
              </FieldGroup>
            </form>
          )}
          {!matches.length && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ListChecks />
                </EmptyMedia>
                <EmptyTitle>{q ? "No matching habits" : "Start a routine"}</EmptyTitle>
                <EmptyDescription>
                  {q ? <Link href={url}>Clear search</Link> : "Add a habit to track your first week."}
                </EmptyDescription>
              </EmptyHeader>
              <Button size="sm" variant="outline" asChild>
                <Link href="/dashboard/habits?edit=new">
                  <Plus data-icon="inline-start" />
                  Add a habit
                </Link>
              </Button>
            </Empty>
          )}
          <div className="flex flex-col gap-3">
            {matches.map((habit) => (
              <Card
                key={habit.id}
                className="grid min-w-0 items-center lg:grid-cols-[minmax(0,1fr)_minmax(20rem,1.4fr)_auto] lg:py-4"
              >
                <CardHeader>
                  <CardTitle className="wrap-anywhere">{habit.title}</CardTitle>
                  <CardDescription className="whitespace-pre-wrap wrap-anywhere">{habit.routine}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <div className="grid grid-cols-7 gap-1">
                    {days.map((day) => {
                      const check = habit.days.find((entry) => entry.check_date === day);
                      const label = format(parseISO(day), "EEE d MMM");
                      return (
                        <form key={day} action={checkDay.bind(null, habit.id, day, check ? version(check) : null)}>
                          <Button
                            type="submit"
                            variant={check ? "default" : "outline"}
                            disabled={day > today}
                            className="h-auto w-full flex-col gap-1 px-0 py-2 aria-[current=date]:ring-2 aria-[current=date]:ring-primary/40"
                            aria-pressed={!!check}
                            aria-current={day === today ? "date" : undefined}
                            aria-label={habit.title + " " + label}
                          >
                            <span>{label.slice(0, 2)}</span>
                            <span>{check ? "\u2713" : Number(day.slice(-2))}</span>
                          </Button>
                        </form>
                      );
                    })}
                  </div>
                  <Progress aria-label={habit.title} value={Math.min(100, (habit.days.length / habit.target) * 100)} />
                </CardContent>
                <CardFooter className="justify-between gap-2 lg:border-none lg:bg-transparent lg:py-0">
                  <span>
                    {habit.days.length} of {habit.target} days
                  </span>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={url + "&edit=" + habit.id}>Edit</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
