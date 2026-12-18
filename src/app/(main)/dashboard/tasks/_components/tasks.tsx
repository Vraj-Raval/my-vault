"use client";

import { useEffect, useState, useTransition } from "react";

import Link from "next/link";

import { addDays, format, isToday, startOfTomorrow } from "date-fns";
import { CheckCircle2, Circle, Pencil, Trash2 } from "lucide-react";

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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import type { CalendarEvent } from "../../calendar/_components/events-data";
import type { Total } from "../../finance/_components/money";
import { OverviewKpis } from "../../finance/_components/overview-kpis";
import { changeProject, changeTask } from "./actions";
import type { Project, TaskRecord } from "./records";

const statuses = { open: "Open", in_progress: "In progress", done: "Done" };

type TasksProps = {
  data: TaskRecord[] | null;
  projects: Project[] | null;
  events?: CalendarEvent[] | null;
  totals?: Total[] | null;
  today?: boolean;
};

export function Tasks({ data, projects, events, totals, today = false }: TasksProps) {
  const [group, setGroup] = useState("");
  const [renaming, setRenaming] = useState<Project | null>(null);
  const projectNames = new Map(projects?.map((project) => [project.id, project.name] as const));
  const [now, setNow] = useState<Date | null>(null);
  const [editing, setEditing] = useState<TaskRecord | null>(null);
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

  if (!data) {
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
  const schedule = events?.filter((event) => new Date(event.ends_at) > now && new Date(event.starts_at) < upcoming);
  const matches = data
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
          setQuery("");
          setFilter("");
        }
      } catch {
        setMessage("Could not confirm the change. Refresh to check your tasks.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-semibold text-2xl tracking-tight">{today ? "Today" : "Tasks"}</h1>
        <div className="flex flex-wrap justify-end gap-2">
          {!today && (
            <Button asChild variant="outline">
              <a href="/dashboard/export" download>
                Export data
              </a>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href={today ? "/dashboard/tasks" : "/dashboard/default"}>{today ? "All tasks" : "Today"}</Link>
          </Button>
        </div>
      </div>
      {!projects && !today && (
        <p className="text-muted-foreground text-sm">
          Projects and repeating tasks are unavailable. Check the database migration and refresh.
        </p>
      )}
      {today && (
        <Card>
          <CardHeader>
            <CardTitle>Upcoming events</CardTitle>
            <CardDescription>Today and the next seven days</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div aria-live="polite" className="space-y-2">
              {!schedule && <p role="alert">Could not load events. Refresh to retry.</p>}
              {schedule?.length === 0 && <p className="text-muted-foreground">No upcoming events.</p>}
              {schedule?.map((event) => {
                const start = new Date(event.starts_at);
                const remind =
                  event.reminder_minutes !== null && start.getTime() - event.reminder_minutes * 60000 <= now.getTime();
                return (
                  <div key={event.id} className="flex flex-wrap items-center gap-2">
                    <time dateTime={event.starts_at} className="text-muted-foreground tabular-nums">
                      {format(start, "EEE d MMM, HH:mm")}
                    </time>
                    {remind && <strong className="text-primary">{start <= now ? "Happening now" : "Reminder"}</strong>}
                    <span className="wrap-anywhere">{event.title}</span>
                  </div>
                );
              })}
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/calendar">Open calendar</Link>
            </Button>
          </CardContent>
        </Card>
      )}
      {today && <OverviewKpis totals={totals?.filter((row) => row.month === format(now, "yyyy-MM")) ?? null} today />}
      <div role="status" className="text-sm empty:hidden">
        {pending ? "Saving…" : message}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{editing ? "Edit task" : "New task"}</CardTitle>
            </CardHeader>
            <CardContent>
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
                        <NativeSelect
                          id="project"
                          name="project"
                          className="w-full"
                          defaultValue={editing?.project_id ?? ""}
                        >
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
                    <Textarea
                      id="details"
                      name="description"
                      maxLength={5000}
                      defaultValue={editing?.description ?? ""}
                    />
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
            </CardContent>
          </Card>
          {!today && projects && (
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
                            onClick={() => save({ ...project, action: "delete" }, "Project deleted.", undefined, true)}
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
        <Card className="min-w-0 xl:col-span-2">
          <CardHeader>
            <CardTitle>
              {today ? format(now, "EEEE, d MMMM") : "All tasks"} · {matches.length}
            </CardTitle>
            {today ? (
              <CardDescription>Overdue, due today, next seven days and unscheduled tasks</CardDescription>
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
          <CardContent className="divide-y">
            {!matches.length && (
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
                    {task.description && (
                      <p className="whitespace-pre-wrap text-muted-foreground">{task.description}</p>
                    )}
                    <p className="text-muted-foreground text-xs">
                      {task.project_id && `${projectNames.get(task.project_id) ?? "Project"} · `}
                      {task.recurrence !== "none" && `Repeats ${task.recurrence} · `}
                      {statuses[task.status]} · {task.priority} priority ·{" "}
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
                      setEditing(task);
                      setMessage("");
                      requestAnimationFrame(() => document.getElementById("task-title")?.focus());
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
      </div>
    </div>
  );
}
