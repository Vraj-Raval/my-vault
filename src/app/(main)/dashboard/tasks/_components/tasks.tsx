"use client";

import { useEffect, useState, useTransition } from "react";

import Link from "next/link";

import { addDays, format, isToday, parseISO, startOfTomorrow } from "date-fns";
import {
  ArrowUpRight,
  Bike,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  ReceiptText,
  Target,
  Trash2,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import type { CalendarEvent } from "../../calendar/_components/events-data";
import { MetricCards } from "../../default/_components/metric-cards";
import { type DailyTotal, PerformanceOverview } from "../../default/_components/performance-overview";
import type { RenewalDate } from "../../life-admin/_components/records";
import { changeProject, changeTask } from "./actions";
import type { Project, TaskRecord } from "./records";

const statuses = { open: "Open", in_progress: "In progress", done: "Done" };

type TasksProps = {
  data: TaskRecord[] | null;
  projects: Project[] | null;
  events?: CalendarEvent[] | null;
  daily?: DailyTotal[] | null;
  habitCount?: { checked: number; total: number };
  notes?: React.ReactNode;
  renewals?: RenewalDate[] | null;
  rides?: { id: string; title: string; start: string | null; reached: number | null }[] | null;
  targets?: { id: string; title: string; start: string }[];
  routines?: React.ReactNode;
  today?: boolean;
};

export function Tasks({
  data,
  projects,
  events,
  daily,
  habitCount,
  notes,
  targets,
  rides,
  renewals,
  routines,
  today = false,
}: TasksProps) {
  const [group, setGroup] = useState("");
  const [renaming, setRenaming] = useState<Project | null>(null);
  const projectNames = new Map(projects?.map((project) => [project.id, project.name] as const));
  const [now, setNow] = useState<Date | null>(null);
  const [editing, setEditing] = useState<TaskRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const ready = now !== null;
  useEffect(() => {
    if (ready && /^#(task|project)-/.test(location.hash)) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "center" });
    }
  }, [ready]);

  if (!data && !today) {
    return (
      <Card>
        <CardContent role="alert">
          Could not load tasks. <Button onClick={() => location.reload()}>Try again</Button>
        </CardContent>
      </Card>
    );
  }
  if (!now) return <p role="status">Loading tasks…</p>;

  const empty = today ? "Nothing due this week." : "Add your first task.";
  const upcoming = addDays(startOfTomorrow(), 7);
  const bills = renewals?.filter((item) => item.start < format(upcoming, "yyyy-MM-dd"));
  const rideDue = rides?.filter((item) => item.reached || (item.start && item.start < format(upcoming, "yyyy-MM-dd")));
  const due = targets?.filter((item) => item.start < format(upcoming, "yyyy-MM-dd"));
  const schedule = events?.filter((event) => new Date(event.ends_at) > now && new Date(event.starts_at) < upcoming);
  const matches = (data ?? [])
    .filter((task) => {
      if (today) return task.status !== "done" && (!task.due_at || new Date(task.due_at) < upcoming);
      return (
        (!group || (task.project_id ?? "unassigned") === group) &&
        (!filter || task.status === filter) &&
        [task.title, task.description, projectNames.get(task.project_id ?? "")].some((value) =>
          value?.toLowerCase().includes(query.trim().toLowerCase()),
        )
      );
    })
    .sort((a, b) => {
      const completed = Number(a.status === "done") - Number(b.status === "done");
      const due = (a.due_at ? Date.parse(a.due_at) : Infinity) - (b.due_at ? Date.parse(b.due_at) : Infinity);
      return completed || due || b.updated_at.localeCompare(a.updated_at);
    });

  function save(command: unknown, success: string, form?: HTMLFormElement, project = false) {
    setMessage("");
    startTransition(async () => {
      try {
        const error = project ? await changeProject(command) : await changeTask(command);
        setMessage(error ?? success);
        if (!error && project) {
          form?.reset();
          setRenaming(null);
          setGroup("");
        } else if (!error && form) {
          setGroup("");
          form.reset();
          setDraft(false);
          setEditing(null);
          setShowForm(false);
          setQuery("");
          setFilter("");
        }
      } catch {
        setMessage("Could not confirm the change. Refresh to check your tasks.");
      }
    });
  }

  const taskForm = (
    <form
      key={editing?.id ?? "new"}
      onChange={() => setDraft(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const entries = new FormData(form);
        const due = entries.get("due_at");
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const values = {
          project_id: projects ? entries.get("project") || null : (editing?.project_id ?? null),
          recurrence: entries.get("repeat") ?? editing?.recurrence ?? "none",
          repeat_zone:
            editing &&
            editing.recurrence !== "none" &&
            editing.due_at &&
            due === format(new Date(editing.due_at), "yyyy-MM-dd'T'HH:mm")
              ? editing.repeat_zone
              : zone,
          ...Object.fromEntries(entries),
          due_at: due ? new Date(String(due)).toISOString() : null,
        };
        save(
          editing
            ? { action: "edit", id: editing.id, updated_at: editing.updated_at, values }
            : { action: "create", values },
          editing ? "Task updated." : "Task added.",
          form,
        );
      }}
    >
      <FieldGroup className="gap-4" inert={pending}>
        <Field>
          <FieldLabel htmlFor="task-title">Title</FieldLabel>
          <Input
            id="task-title"
            name="title"
            required
            pattern=".*\S.*"
            maxLength={250}
            placeholder="What needs doing?"
            defaultValue={editing?.title}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="due">Due date and time (optional)</FieldLabel>
          <Input
            id="due"
            type="datetime-local"
            name="due_at"
            defaultValue={editing?.due_at ? format(new Date(editing.due_at), "yyyy-MM-dd'T'HH:mm") : ""}
          />
        </Field>
        {projects && (
          <>
            <Field>
              <FieldLabel htmlFor="project">Project</FieldLabel>
              <NativeSelect id="project" name="project" className="w-full" defaultValue={editing?.project_id ?? ""}>
                <NativeSelectOption value="">Unassigned</NativeSelectOption>
                {projects.map(({ id, name }) => (
                  <NativeSelectOption key={id} value={id}>
                    {name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="repeat">Repeat</FieldLabel>
              <NativeSelect id="repeat" name="repeat" defaultValue={editing?.recurrence ?? "none"}>
                <NativeSelectOption value="none">Does not repeat</NativeSelectOption>
                <NativeSelectOption value="daily">Daily</NativeSelectOption>
                <NativeSelectOption value="weekly">Weekly</NativeSelectOption>
                <NativeSelectOption value="monthly">Monthly</NativeSelectOption>
              </NativeSelect>
              <p className="text-muted-foreground text-xs">
                Completing a repeating task schedules the next one from its due date.
              </p>
            </Field>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="priority">Priority</FieldLabel>
            <NativeSelect id="priority" name="priority" defaultValue={editing?.priority ?? "normal"}>
              <NativeSelectOption value="low">Low</NativeSelectOption>
              <NativeSelectOption value="normal">Normal</NativeSelectOption>
              <NativeSelectOption value="high">High</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="status">Status</FieldLabel>
            <NativeSelect id="status" name="status" defaultValue={editing?.status ?? "open"}>
              {Object.entries(statuses).map(([key, label]) => (
                <NativeSelectOption key={key} value={key}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="details">Details (optional)</FieldLabel>
          <Textarea id="details" name="description" maxLength={5000} defaultValue={editing?.description ?? ""} />
        </Field>
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {editing ? "Save changes" : "Add task"}
          </Button>
          {editing && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowForm(false);
                setDraft(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
          )}
          {!editing && draft && (
            <Button type="reset" variant="outline" onClick={() => setDraft(false)}>
              Clear
            </Button>
          )}
        </div>
      </FieldGroup>
    </form>
  );
  const feedback = (
    <div role="status" className="text-sm empty:hidden">
      {pending ? "Saving…" : message}
    </div>
  );
  const taskList = (
    <Card className={today ? "min-w-0" : "min-w-0 xl:col-span-2 xl:col-start-1 xl:row-start-1"}>
      <CardHeader>
        <CardTitle>
          {today ? "Task queue" : "All tasks"} · {matches.length}
        </CardTitle>
        {today ? (
          <>
            <CardDescription>Next 7 days & unscheduled</CardDescription>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/tasks">
                  All tasks
                  <ArrowUpRight data-icon="inline-end" />
                </Link>
              </Button>
            </CardAction>
          </>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Input
              aria-label="Search tasks"
              placeholder="Search titles and details"
              className="min-w-32 flex-1"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {projects && (
              <NativeSelect
                className="max-w-full"
                aria-label="Filter by project"
                value={group}
                onChange={(event) => setGroup(event.target.value)}
              >
                <NativeSelectOption value="">All projects</NativeSelectOption>
                <NativeSelectOption value="unassigned">Unassigned</NativeSelectOption>
                {projects.map(({ id, name }) => (
                  <NativeSelectOption key={id} value={id}>
                    {name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
            <NativeSelect aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <NativeSelectOption value="">All statuses</NativeSelectOption>
              {Object.entries(statuses).map(([key, label]) => (
                <NativeSelectOption key={key} value={key}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        )}
      </CardHeader>
      <CardContent className={today ? "max-h-80 divide-y overflow-y-auto" : "divide-y"}>
        {today && !matches.length && (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Task queue clear</EmptyTitle>
              <EmptyDescription>No open deadlines this week or unscheduled tasks.</EmptyDescription>
            </EmptyHeader>
            <Button variant="outline" size="sm" onClick={() => setShowForm(true)}>
              Add task
            </Button>
          </Empty>
        )}
        {!today && !matches.length && (
          <p className="text-muted-foreground text-sm">{query || filter || group ? "No matching tasks." : empty}</p>
        )}
        {matches.map((task) => {
          const completed = task.recurrence === "none" ? "Task completed." : "Next task scheduled.";
          const done = task.status === "done";
          const due = task.due_at ? new Date(task.due_at) : null;
          const late = !done && due && due < now;
          return (
            <div
              key={task.id}
              id={`task-${task.id}`}
              className="flex scroll-mt-24 items-start gap-2 py-3 first:pt-0 last:pb-0 target:bg-muted"
            >
              <Button
                variant="ghost"
                size="icon"
                disabled={pending || !!editing}
                aria-label={`${done ? "Reopen" : "Complete"} ${task.title}`}
                onClick={() =>
                  save(
                    { ...task, action: "edit", values: { ...task, status: done ? "open" : "done" } },
                    done ? "Task reopened." : completed,
                  )
                }
              >
                {done ? <CheckCircle2 /> : <Circle />}
              </Button>
              <div className="min-w-0 flex-1 space-y-1 pt-1 text-sm wrap-anywhere">
                <p className={done ? "text-muted-foreground line-through" : "font-medium"}>{task.title}</p>
                {!today && task.description && (
                  <p className="whitespace-pre-wrap text-muted-foreground">{task.description}</p>
                )}
                <p className="text-muted-foreground text-xs">
                  {task.project_id && `${projectNames.get(task.project_id) ?? "Project"} · `}
                  {task.recurrence !== "none" && `Repeats ${task.recurrence} · `}
                  {(!today || task.status !== "open") && statuses[task.status] + " / "}
                  {(!today || task.priority !== "normal") && task.priority + " priority / "}
                  <span className={late ? "text-destructive" : undefined}>
                    {late && "Overdue · "}
                    {due ? format(due, isToday(due) ? "'Today' HH:mm" : "d MMM yyyy, HH:mm") : "No due date"}
                  </span>
                </p>
              </div>
              <Button
                aria-label={`Edit ${task.title}`}
                variant="ghost"
                size="icon"
                disabled={pending || !!editing || draft}
                title={draft ? "Save or clear your draft first" : "Edit task"}
                onClick={() => {
                  if (today) setShowForm(true);
                  setEditing(task);
                  setMessage("");
                  if (!today) requestAnimationFrame(() => document.getElementById("task-title")?.focus());
                }}
              >
                <Pencil />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={pending || !!editing}
                    aria-label={`Delete ${task.title}`}
                  >
                    <Trash2 />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete task?</AlertDialogTitle>
                    <AlertDialogDescription className="wrap-anywhere">
                      “{task.title}” will be permanently deleted.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() =>
                        save({ action: "delete", id: task.id, updated_at: task.updated_at }, "Task deleted.")
                      }
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
  if (!today) {
    const counts = (data ?? []).reduce(
      (result, task) => {
        result[task.status]++;
        return result;
      },
      { open: 0, in_progress: 0, done: 0 },
    );
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="vault-kicker">Workspace</p>
            <h1 className="font-semibold text-3xl tracking-tight">Tasks</h1>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {!today && (
              <Button asChild variant="outline">
                <a href="/dashboard/export" download>
                  Export data
                </a>
              </Button>
            )}
            <Button className="xl:hidden" onClick={() => document.getElementById("task-title")?.focus()}>
              {editing ? "Edit task" : "New task"}
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/default">Today</Link>
            </Button>
          </div>
        </div>
        {!projects && !today && (
          <p className="text-muted-foreground text-sm">
            Projects and repeating tasks are unavailable. Check the database migration and refresh.
          </p>
        )}

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border md:grid-cols-4">
          {Object.entries({ all: "All tasks", ...statuses }).map(([key, label]) => {
            const status = key === "all" ? "" : key;
            return (
              <Button
                variant="ghost"
                key={key}
                type="button"
                aria-pressed={filter === status}
                onClick={() => {
                  setGroup("");
                  setQuery("");
                  setFilter(status);
                }}
                className="h-auto w-full items-stretch whitespace-normal flex items-center justify-between gap-2 bg-card px-4 py-4 text-left text-sm transition-colors hover:bg-accent focus-visible:inset-ring-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                <span>{label}</span>
                <span className="font-semibold text-2xl tabular-nums">
                  {key === "all" ? data?.length : counts[key as keyof typeof counts]}
                </span>
              </Button>
            );
          })}
        </div>
        {feedback}
        <div className="grid items-start gap-5 xl:grid-cols-3">
          {taskList}
          <div className="flex min-w-0 flex-col gap-4 xl:col-start-3 xl:row-start-1">
            <Card className="min-w-0 border-t-4 border-primary">
              <CardHeader>
                <CardTitle>{editing ? "Edit task" : "New task"}</CardTitle>
              </CardHeader>
              <CardContent>{taskForm}</CardContent>
            </Card>
            {projects && (
              <Card>
                <CardHeader>
                  <CardTitle>Projects</CardTitle>
                  <CardDescription>Group related tasks and filter them by project.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <form
                    key={renaming?.id ?? "create"}
                    className="flex flex-wrap gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const form = event.currentTarget;
                      const name = new FormData(form).get("name");
                      save(
                        renaming ? { ...renaming, action: "rename", name } : { action: "create", name },
                        renaming ? "Project renamed." : "Project created.",
                        form,
                        true,
                      );
                    }}
                  >
                    <Input
                      id="project-name"
                      name="name"
                      aria-label="Project name"
                      placeholder="Project name"
                      maxLength={100}
                      className="min-w-32 flex-1"
                      defaultValue={renaming?.name}
                      disabled={pending}
                      required
                    />
                    <Button type="submit" disabled={pending}>
                      {renaming ? "Save" : "Add project"}
                    </Button>
                    {renaming && (
                      <Button type="button" variant="outline" onClick={() => setRenaming(null)}>
                        Cancel
                      </Button>
                    )}
                  </form>
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      id={`project-${project.id}`}
                      className="flex items-center gap-1 target:bg-muted"
                    >
                      <span className="min-w-0 flex-1 wrap-anywhere">{project.name}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Rename ${project.name}`}
                        disabled={pending || !!renaming}
                        onClick={() => {
                          setRenaming(project);
                          requestAnimationFrame(() => document.getElementById("project-name")?.focus());
                        }}
                      >
                        <Pencil />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete ${project.name}`}
                            disabled={pending || !!renaming || !!editing || draft}
                          >
                            <Trash2 />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete project?</AlertDialogTitle>
                            <AlertDialogDescription className="wrap-anywhere">
                              Deleting “{project.name}” keeps its tasks and makes them unassigned.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              variant="destructive"
                              onClick={() =>
                                save({ ...project, action: "delete" }, "Project deleted.", undefined, true)
                              }
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }
  const day = format(now, "yyyy-MM-dd");
  const reminders = [
    ...(bills ?? []).map((item) => ({
      id: "bill-" + item.id,
      title: item.title,
      date: item.start,
      type: "Renewal",
      href: "/dashboard/life-admin#renewal-" + item.id,
      icon: ReceiptText,
    })),
    ...(due ?? []).map((item) => ({
      id: "goal-" + item.id,
      title: item.title,
      date: item.start,
      type: "Goal",
      href: "/dashboard/goals#goal-" + item.id,
      icon: Target,
    })),
    ...(rideDue ?? []).map((item) => ({
      id: "ride-" + item.id,
      title: item.title,
      date: item.reached ? day : (item.start ?? day),
      type: item.reached ? item.reached + " km reached" : "My Ride",
      href: "/dashboard/my-ride?edit=" + item.id,
      icon: Bike,
    })),
  ];
  const agenda = [
    ...reminders.map((item) => ({
      ...item,
      time: "",
      sort: parseISO(item.date).getTime(),
      alert: item.date < day ? "Overdue" : item.date === day ? "Due today" : "",
    })),
    ...(schedule ?? []).map((event) => {
      const start = new Date(event.starts_at);
      const remind =
        event.reminder_minutes !== null && start.getTime() - event.reminder_minutes * 60000 <= now.getTime();
      return {
        id: event.id,
        title: event.title,
        date: format(start, "yyyy-MM-dd"),
        time: format(start, "HH:mm"),
        sort: start.getTime(),
        type: "Event",
        href: "/dashboard/calendar?event=" + event.id,
        icon: CalendarDays,
        alert: start <= now ? "Happening now" : remind ? "Reminder" : "",
      };
    }),
  ].sort((a, b) => Number(!!b.time && !!b.alert) - Number(!!a.time && !!a.alert) || a.sort - b.sort);
  const next = schedule?.find((item) => new Date(item.starts_at) > now);
  const open = data?.filter((task) => task.status !== "done");
  const complete = data?.filter(
    (task) => task.status === "done" && task.completed_at && isToday(new Date(task.completed_at)),
  );
  const hasReminders = bills && due && rideDue;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="vault-kicker">Daily overview</p>
          <h1 className="font-semibold text-3xl tracking-tight">Today</h1>
          <p className="text-muted-foreground text-sm">{format(now, "EEEE, d MMMM yyyy")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/weekly-review">
              <CalendarCheck data-icon="inline-start" />
              Weekly review
            </Link>
          </Button>
          <Dialog
            open={showForm}
            onOpenChange={(visible) => {
              if (pending) return;
              setShowForm(visible);
              setMessage("");
              if (!visible) {
                setEditing(null);
                setDraft(false);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button disabled={!data || pending}>
                <Plus data-icon="inline-start" />
                New task
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{editing ? "Edit task" : "New task"}</DialogTitle>
                <DialogDescription>
                  {projects
                    ? "Set a deadline or leave this task unscheduled."
                    : "Projects and repeat options are unavailable."}
                </DialogDescription>
              </DialogHeader>
              {taskForm}
              <p role="status" className="empty:hidden">
                {pending ? "Saving..." : message}
              </p>
            </DialogContent>
          </Dialog>
        </div>
      </header>
      {!showForm && feedback}
      <MetricCards
        tasks={open?.length ?? null}
        overdue={open?.filter((task) => task.due_at && new Date(task.due_at) < now).length ?? 0}
        completed={complete?.length ?? 0}
        events={schedule?.length ?? null}
        nextEvent={
          next
            ? format(new Date(next.starts_at), isToday(new Date(next.starts_at)) ? "'today' HH:mm" : "EEE, HH:mm")
            : undefined
        }
        routines={habitCount}
        reminders={hasReminders ? reminders.length : null}
        due={reminders.filter((item) => item.date <= day).length}
      />
      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7 xl:row-start-2">
          {data ? (
            taskList
          ) : (
            <Card>
              <CardContent role="alert">Could not load tasks. Refresh to retry.</CardContent>
            </Card>
          )}
        </div>
        <Card id="agenda" className="min-w-0 scroll-mt-20 xl:col-span-5 xl:col-start-8 xl:row-start-1">
          <CardHeader>
            <CardTitle>Agenda</CardTitle>
            <CardDescription>Today and the next 7 days</CardDescription>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/calendar">
                  Calendar
                  <ArrowUpRight data-icon="inline-end" />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="max-h-80 divide-y overflow-y-auto">
            {(!schedule || !hasReminders) && <p role="alert">Some events or reminders could not be loaded.</p>}
            {schedule && hasReminders && !agenda.length && (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>Nothing scheduled</EmptyTitle>
                  <EmptyDescription>Events, renewals, goal dates and bike reminders appear here.</EmptyDescription>
                </EmptyHeader>
                <Button asChild variant="outline" size="sm">
                  <Link href="/dashboard/calendar">Open calendar</Link>
                </Button>
              </Empty>
            )}
            <div aria-live="polite" className="divide-y">
              {agenda.map(({ id, icon: Icon, title, date, type, href, alert, time }) => (
                <Link
                  key={id}
                  href={href}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 hover:text-primary focus-visible:inset-ring-2"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-4" aria-hidden />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="wrap-anywhere font-medium text-sm">{title}</span>
                    <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
                      {type}
                      {alert && <Badge variant={alert === "Overdue" ? "destructive" : "secondary"}>{alert}</Badge>}
                    </div>
                  </div>
                  <time dateTime={date} className="shrink-0 text-right text-sm tabular-nums">
                    {date === day ? "Today" : format(parseISO(date), "d MMM")}
                    {time && <span className="block text-muted-foreground text-xs">{time}</span>}
                  </time>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="min-w-0 xl:col-span-7 xl:col-start-1 xl:row-start-1">
          <PerformanceOverview daily={daily ?? null} now={now} />
        </div>
        <div className="flex min-w-0 flex-col gap-5 xl:col-span-5 xl:col-start-8 xl:row-start-2">
          {routines}
          {notes}
        </div>
      </div>
    </div>
  );
}
