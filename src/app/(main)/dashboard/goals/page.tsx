import Link from "next/link";

import { Plus, Target } from "lucide-react";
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

import { currencies, money } from "../finance/_components/money";
import { readTasks } from "../tasks/_components/records";
import { saveGoal } from "./_components/actions";
import { readGoals } from "./_components/records";

export const metadata: Metadata = { title: "Goals & Wishlist | My Vault" };

type Params = { edit?: string; error?: string; q?: string; filter?: string };
const path = "/dashboard/goals";

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const [params, goals, tasks] = await Promise.all([searchParams, readGoals(), readTasks()]);
  if (!goals || !tasks) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Could not load goals and tasks. Refresh to retry.</AlertDescription>
      </Alert>
    );
  }

  const taskNames = new Map(tasks.map((task) => [task.id, task.title]));
  const active = goals.filter((goal) => !goal.done);
  const steps = active.flatMap((goal) => goal.milestones);
  const finishedSteps = steps.filter((step) => step.done).length;
  const current = goals.find((goal) => goal.id === params.edit);
  const q = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";
  const matches = goals.filter((goal) => {
    const terms = [goal.title, taskNames.get(goal.task_id ?? ""), ...goal.milestones.map((step) => step.title)];
    if (!terms.some((term) => term?.toLowerCase().includes(q))) return false;
    if (params.filter === "done") return goal.done;
    if (params.filter === "active") return !goal.done;
    return !params.filter || goal.kind === params.filter;
  });

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <Target className="size-5" aria-hidden />
          </div>
          <div>
            <p className="vault-kicker">Plans and savings</p>
            <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">Goals &amp; Wishlist</h1>
          </div>
        </div>
        {!current && params.edit !== "new" && (
          <Button asChild>
            <Link href="?edit=new">Add item</Link>
          </Button>
        )}
      </header>
      {params.error && (
        <Alert variant="destructive">
          <AlertDescription>
            {params.error === "input"
              ? "Check the title, amounts and milestones. Use up to 100 steps of 250 characters each."
              : "Could not save changes. Refresh and check whether the item or linked task has changed."}
          </AlertDescription>
        </Alert>
      )}
      {current || params.edit === "new" ? (
        <Card className="vault-editor">
          <CardHeader>
            <CardTitle>{current ? "Edit item" : "New goal or wish"}</CardTitle>
            <CardDescription>Track savings manually. These amounts do not change your Money balance.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              key={current?.id ?? "new"}
              action={saveGoal.bind(null, current?.id ?? null, current?.updated_at ?? null)}
            >
              <FieldGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor="title">Title</FieldLabel>
                  <Input id="title" name="title" required maxLength={250} defaultValue={current?.title} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="kind">Type</FieldLabel>
                  <NativeSelect id="kind" name="kind" defaultValue={current?.kind} className="w-full">
                    <NativeSelectOption value="goal">Goal</NativeSelectOption>
                    <NativeSelectOption value="wish">Wishlist</NativeSelectOption>
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="date">Target date</FieldLabel>
                  <Input id="date" type="date" name="date" defaultValue={current?.target_date ?? ""} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="task">Linked task</FieldLabel>
                  <NativeSelect id="task" name="task" defaultValue={current?.task_id ?? ""} className="w-full">
                    <NativeSelectOption value="">None</NativeSelectOption>
                    {tasks.map((task) => (
                      <NativeSelectOption key={task.id} value={task.id}>
                        {task.title}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="status">Status</FieldLabel>
                  <NativeSelect
                    id="status"
                    name="status"
                    defaultValue={current?.done ? "done" : "active"}
                    className="w-full"
                  >
                    <NativeSelectOption value="active">Active</NativeSelectOption>
                    <NativeSelectOption value="done">Completed</NativeSelectOption>
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="currency">Currency</FieldLabel>
                  <NativeSelect id="currency" name="currency" defaultValue={current?.currency} className="w-full">
                    {currencies.map((code) => (
                      <NativeSelectOption key={code}>{code}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                {(["target", "saved"] as const).map((name) => {
                  const amount = name === "target" ? current?.target_minor : current?.saved_minor;
                  return (
                    <Field key={name}>
                      <FieldLabel htmlFor={name}>{name === "target" ? "Target or estimated cost" : "Saved"}</FieldLabel>
                      <Input
                        id={name}
                        name={name}
                        type="number"
                        min={name === "target" ? 0.01 : 0}
                        step="0.01"
                        max="9999999999.99"
                        defaultValue={amount ? amount / 100 : ""}
                      />
                    </Field>
                  );
                })}
                <Field className="col-span-full">
                  <FieldLabel htmlFor="milestones">Milestones</FieldLabel>
                  <Textarea
                    id="milestones"
                    name="milestones"
                    placeholder="One step per line"
                    defaultValue={current?.milestones.map((step) => (step.done ? "[x] " : "") + step.title).join("\n")}
                  />
                  <p className="text-muted-foreground text-sm">Start a line with [x] to mark that step complete.</p>
                </Field>
                <Field orientation="horizontal" className="col-span-full flex-wrap">
                  <Button type="submit">Save item</Button>
                  <Button asChild variant="outline">
                    <Link href={path}>Cancel</Link>
                  </Button>
                  {current && (
                    <details>
                      <summary className="cursor-pointer text-destructive text-sm">Delete item</summary>
                      <Button type="submit" name="remove" value="yes" variant="destructive" formNoValidate>
                        Confirm permanent deletion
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
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="vault-feature lg:col-span-3">
              <CardHeader>
                <CardDescription>Goals and wishes completed</CardDescription>
                <CardTitle>
                  <span className="text-4xl font-semibold tabular-nums">{goals.length - active.length}</span> of{" "}
                  {goals.length}
                </CardTitle>
              </CardHeader>
              <CardContent className="mt-auto flex flex-col gap-3">
                <Progress
                  aria-label="Completed plans"
                  value={goals.length ? (100 * (goals.length - active.length)) / goals.length : 0}
                />
                <span>
                  {active.filter((g) => g.kind === "goal").length} active goals /{" "}
                  {active.filter((g) => g.kind === "wish").length} wishes
                </span>
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Next milestones</CardTitle>
                <CardDescription>
                  {finishedSteps} of {steps.length} completed across active plans
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {steps.length === finishedSteps && (
                  <p className="text-sm text-muted-foreground">Add steps to a goal to see them here.</p>
                )}
                {active
                  .filter((g) => g.milestones.some((step) => !step.done))
                  .slice(0, 3)
                  .map((goal) => (
                    <Link
                      key={goal.id}
                      className="flex min-w-0 justify-between gap-3 text-sm hover:underline"
                      href={"?edit=" + goal.id}
                    >
                      <span className="truncate">{goal.milestones.find((step) => !step.done)?.title}</span>
                      <span className="max-w-1/3 truncate text-muted-foreground">{goal.title}</span>
                    </Link>
                  ))}
              </CardContent>
            </Card>
          </div>
          <form className="vault-toolbar" action={path}>
            <FieldGroup className="flex-row flex-wrap items-center gap-2">
              <Field className="min-w-40 flex-1">
                <Input
                  name="q"
                  type="search"
                  aria-label="Search goals and wishes"
                  placeholder="Search"
                  defaultValue={q}
                />
              </Field>
              <NativeSelect name="filter" aria-label="Filter items" defaultValue={params.filter}>
                <NativeSelectOption value="">All items</NativeSelectOption>
                <NativeSelectOption value="goal">Goals</NativeSelectOption>
                <NativeSelectOption value="wish">Wishlist</NativeSelectOption>
                <NativeSelectOption value="active">Active</NativeSelectOption>
                <NativeSelectOption value="done">Completed</NativeSelectOption>
              </NativeSelect>
              <Button variant="outline" type="submit">
                Apply
              </Button>
            </FieldGroup>
          </form>
          {!matches.length && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Target />
                </EmptyMedia>
                <EmptyTitle>{goals.length ? "No matching items" : "What are you working toward?"}</EmptyTitle>
                <EmptyDescription>
                  {goals.length ? (
                    <Link href={path}>Clear filters</Link>
                  ) : (
                    "Add a goal or something you want to save for."
                  )}
                </EmptyDescription>
              </EmptyHeader>
              <Button size="sm" variant="outline" asChild>
                <Link href="/dashboard/goals?edit=new">
                  <Plus data-icon="inline-start" />
                  Add a goal
                </Link>
              </Button>
            </Empty>
          )}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {matches.map((goal) => {
              const completed = goal.milestones.filter((step) => step.done).length;
              const task = goal.task_id && taskNames.get(goal.task_id);
              return (
                <Card key={goal.id} id={`goal-${goal.id}`} className="vault-lift min-w-0 scroll-mt-20">
                  <CardHeader>
                    <CardDescription>
                      {goal.kind === "wish" ? "Wishlist" : "Goal"} / {goal.done ? "Completed" : "Active"}
                    </CardDescription>
                    <CardTitle className="wrap-anywhere">{goal.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-3 text-sm">
                    {goal.target_date && <time dateTime={goal.target_date}>Target date {goal.target_date}</time>}
                    {goal.target_minor ? (
                      <>
                        <p>
                          {money(goal.saved_minor, goal.currency)} saved of {money(goal.target_minor, goal.currency)}
                        </p>
                        <Progress
                          aria-label="Savings"
                          value={Math.min(100, (100 * goal.saved_minor) / goal.target_minor)}
                        />
                      </>
                    ) : (
                      goal.saved_minor > 0 && <p>{money(goal.saved_minor, goal.currency)} saved</p>
                    )}
                    {goal.milestones.length > 0 && (
                      <details>
                        <summary className="cursor-pointer">
                          {completed} of {goal.milestones.length} milestones
                        </summary>
                        <ol className="list-inside list-decimal wrap-anywhere">
                          {goal.milestones.map((step, index) => (
                            <li key={`${index}-${step.title}`}>{step.done ? <s>{step.title}</s> : step.title}</li>
                          ))}
                        </ol>
                      </details>
                    )}
                    {task && (
                      <Link className="wrap-anywhere underline" href={`/dashboard/tasks#task-${goal.task_id}`}>
                        {task}
                      </Link>
                    )}
                  </CardContent>
                  <CardFooter className="justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {goal.done
                        ? "Completed"
                        : goal.target_minor
                          ? money(Math.max(0, goal.target_minor - goal.saved_minor), goal.currency) + " remaining"
                          : "In progress"}
                    </span>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`?edit=${goal.id}`} aria-label={`Edit ${goal.title}`}>
                        Edit
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
