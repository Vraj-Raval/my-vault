"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { useCalendarController } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import multiMonthPlugin from "@fullcalendar/react/multimonth";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import { addHours, endOfMonth, format, startOfMonth } from "date-fns";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, XIcon } from "lucide-react";

import { EventCalendarViews } from "@/components/calendar/event-calendar-views";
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
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import type { RenewalDate } from "../../life-admin/_components/records";
import { changeEvent } from "./actions";
import type { CalendarEvent } from "./events-data";

const views = [
  { key: "dayGridMonth", label: "Month" },
  { key: "timeGridWeek", label: "Week" },
  { key: "timeGridDay", label: "Day" },
];

const calendars = [
  { key: "all", label: "All calendars" },
  { key: "events", label: "Events" },
  { key: "tasks", label: "Task deadlines" },
  { key: "renewals", label: "Renewals" },
  { key: "rides", label: "My Ride" },
  { key: "goals", label: "Goals & Wishlist" },
];

const plugins = [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, multiMonthPlugin];

interface CalendarProps {
  selectedId?: string;
  records: CalendarEvent[] | null;
  renewals?: RenewalDate[] | null;
  rides?: { id: string; title: string; start: string | null; reached: number | null }[] | null;
  targets?: { id: string; title: string; start: string }[];
  deadlines?: { id: string; title: string; start: string }[];
}

const localFormat = "yyyy-MM-dd'T'HH:mm";

export function Calendar({ records, deadlines, targets, rides, renewals, selectedId }: CalendarProps) {
  const router = useRouter();
  const controller = useCalendarController();
  const [selectedCalendar, setSelectedCalendar] = React.useState("all");
  const [query, setQuery] = React.useState("");
  const selected = records?.find((event) => event.id === selectedId);
  const [editor, setEditor] = React.useState<{ start: Date; event?: CalendarEvent } | null>(
    selected ? { start: new Date(selected.starts_at), event: selected } : null,
  );
  const [error, setError] = React.useState("");
  const [pending, startTransition] = React.useTransition();
  const [range, setRange] = React.useState(() => ({
    title: format(new Date(), "MMMM yyyy"),
    start: startOfMonth(new Date()),
    end: endOfMonth(new Date()),
  }));

  const items = React.useMemo(() => {
    const search = query.trim().toLowerCase();
    const events = (records ?? []).map((event) => ({
      id: event.id,
      title: event.title,
      start: event.starts_at,
      end: event.ends_at,
      details: event.details,
    }));
    const tasks = (deadlines ?? []).map((task) => ({
      id: "task-" + task.id,
      title: "Due · " + task.title,
      start: task.start,
      end: undefined,
      details: "",
    }));
    const goals = (targets ?? []).map((goal) => ({
      id: "goal-" + goal.id,
      title: "Target - " + goal.title,
      start: goal.start + "T00:00:00",
      allDay: true,
      end: undefined,
      details: "",
    }));
    const reminders = (rides ?? []).flatMap((ride) =>
      ride.start
        ? [
            {
              id: "ride-" + ride.id,
              title: "My Ride - " + ride.title,
              start: ride.start + "T00:00:00",
              allDay: true,
              end: undefined,
              details: "",
            },
          ]
        : [],
    );
    const bills = (renewals ?? []).map((item) => ({
      id: "renewal-" + item.id,
      title: "Renewal - " + item.title,
      start: item.start + "T00:00:00",
      allDay: true,
      end: undefined,
      details: "",
    }));
    const visible = [
      ...(selectedCalendar === "all" || selectedCalendar === "renewals" ? bills : []),
      ...(selectedCalendar === "all" || selectedCalendar === "rides" ? reminders : []),
      ...(selectedCalendar === "all" || selectedCalendar === "events" ? events : []),
      ...(selectedCalendar === "all" || selectedCalendar === "tasks" ? tasks : []),
      ...(selectedCalendar === "all" || selectedCalendar === "goals" ? goals : []),
    ];
    return visible.filter((item) => [item.title, item.details].some((value) => value.toLowerCase().includes(search)));
  }, [records, deadlines, targets, rides, renewals, query, selectedCalendar]);

  const count = items.filter(
    (item) =>
      new Date(item.start) < range.end &&
      (item.end ? new Date(item.end) > range.start : new Date(item.start) >= range.start),
  ).length;

  function open(start: Date, event?: CalendarEvent) {
    setError("");
    setEditor({ start, event });
  }

  function selectItem(id: string) {
    if (id.startsWith("renewal-")) {
      router.push(`/dashboard/life-admin#${id}`);
      return;
    }
    if (id.startsWith("ride-")) {
      router.push(`/dashboard/my-ride?edit=${id.slice(5)}`);
      return;
    }
    if (id.startsWith("goal-")) {
      router.push(`/dashboard/goals#${id}`);
      return;
    }
    if (id.startsWith("task-")) {
      router.push(`/dashboard/tasks#${id}`);
      return;
    }
    const event = records?.find((record) => record.id === id);
    if (event) open(new Date(event.starts_at), event);
  }

  function save(command: unknown, date?: Date) {
    setError("");
    startTransition(async () => {
      try {
        const failure = await changeEvent(command);
        if (failure) return setError(failure);
        setEditor(null);
        if (date) {
          setQuery("");
          setSelectedCalendar("all");
          controller.gotoDate(date);
        }
      } catch {
        setError("Could not confirm your change. Refresh to check the calendar.");
      }
    });
  }

  const current = editor?.event;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="vault-kicker">Schedule</p>
          <h1 className="text-3xl font-semibold tracking-tight">Calendar</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {calendars
            .filter((option) => option.key !== "all")
            .map((option) => (
              <Button
                size="sm"
                key={option.key}
                variant={selectedCalendar === option.key ? "default" : "outline"}
                aria-pressed={selectedCalendar === option.key}
                onClick={() => setSelectedCalendar(selectedCalendar === option.key ? "all" : option.key)}
              >
                {option.label}
              </Button>
            ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="bg-sidebar text-sidebar-foreground flex flex-col gap-4 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 shrink-0 flex-col gap-1">
            <div className="text-lg leading-none font-medium">{range.title}</div>
            <p className="text-muted-foreground text-sm">{count} scheduled in view</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={selectedCalendar} onValueChange={setSelectedCalendar}>
              <SelectTrigger aria-label="Show calendar items" className="w-full sm:w-44">
                <CalendarIcon />
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectGroup>
                  {calendars.map((calendar) => (
                    <SelectItem key={calendar.key} value={calendar.key}>
                      {calendar.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <ButtonGroup>
              <Button size="icon" variant="outline" aria-label="Previous period" onClick={() => controller.prev()}>
                <ChevronLeft />
              </Button>
              <Button variant="outline" onClick={() => controller.today()}>
                Today
              </Button>
              <Button size="icon" variant="outline" aria-label="Next period" onClick={() => controller.next()}>
                <ChevronRight />
              </Button>
            </ButtonGroup>
            <Select
              value={controller.view?.type ?? views[0].key}
              onValueChange={(value) => {
                controller.changeView(value);
              }}
            >
              <SelectTrigger aria-label="Calendar view">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  {views.map((v) => (
                    <SelectItem key={v.key} value={v.key}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button disabled={!records} onClick={() => open(addHours(new Date(), 1))}>
              <Plus />
              Add event
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-b bg-muted/30 p-3">
          {renewals === null && <p role="alert">Could not load renewals.</p>}
          {rides === null && <p role="alert">Could not load bike reminders.</p>}
          {(!records || !deadlines || !targets) && (
            <p role="alert">Could not load {!records ? "events" : !deadlines ? "tasks" : "goals"}. Refresh to retry.</p>
          )}
          <Input
            type="search"
            aria-label="Search all dates"
            placeholder="Search all calendar items"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query.trim() && (
            <div className="flex max-h-48 flex-col overflow-auto">
              {!items.length && <p className="text-muted-foreground text-sm">No matches.</p>}
              {items.map((item) => (
                <Button key={item.id} variant="ghost" className="justify-start" onClick={() => selectItem(item.id)}>
                  {format(new Date(item.start), "allDay" in item ? "d MMM yyyy" : "d MMM yyyy HH:mm")}{" "}
                  <span className="truncate">{item.title}</span>
                </Button>
              ))}
            </div>
          )}
        </div>
        <EventCalendarViews
          controller={controller}
          initialView={views[0].key}
          plugins={[...plugins]}
          popoverCloseContent={() => <XIcon className="text-muted-foreground group-hover:text-foreground size-5" />}
          events={items}
          nowIndicator
          eventClick={({ event }) => selectItem(event.id)}
          dateClick={({ date, allDay }) => {
            if (records) open(allDay ? addHours(date, 9) : date);
          }}
          datesSet={({ view }) => {
            setRange({ title: view.title, start: view.currentStart, end: view.currentEnd });
          }}
        />
        <Dialog
          open={!!editor}
          onOpenChange={(value) => {
            if (!value && !pending) setEditor(null);
          }}
        >
          {editor && (
            <DialogContent className="max-h-[90dvh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{current ? "Edit event" : "New event"}</DialogTitle>
                <DialogDescription>Times use your local time zone. Reminders appear on Today.</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const start = new Date(String(form.get("start")));
                  const end = new Date(String(form.get("end")));
                  if (!(end > start)) return setError("Choose an end time after the start.");
                  const values = {
                    title: form.get("title"),
                    details: form.get("details"),
                    starts_at: start.toISOString(),
                    ends_at: end.toISOString(),
                    reminder_minutes: form.get("lead") === "" ? null : Number(form.get("lead")),
                  };
                  save(current ? { ...current, action: "edit", values } : { action: "create", values }, start);
                }}
              >
                <FieldGroup className="gap-4" inert={pending}>
                  <Field>
                    <FieldLabel htmlFor="event-title">Title</FieldLabel>
                    <Input id="event-title" name="title" required maxLength={250} defaultValue={current?.title} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="start">Starts</FieldLabel>
                    <Input
                      id="start"
                      name="start"
                      type="datetime-local"
                      required
                      defaultValue={format(editor.start, localFormat)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="end">Ends</FieldLabel>
                    <Input
                      id="end"
                      name="end"
                      type="datetime-local"
                      required
                      defaultValue={format(
                        current ? new Date(current.ends_at) : addHours(editor.start, 1),
                        localFormat,
                      )}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="lead">Reminder</FieldLabel>
                    <NativeSelect id="lead" name="lead" defaultValue={current?.reminder_minutes ?? ""}>
                      <NativeSelectOption value="">No reminder</NativeSelectOption>
                      <NativeSelectOption value="0">At start</NativeSelectOption>
                      <NativeSelectOption value="15">15 minutes before</NativeSelectOption>
                      <NativeSelectOption value="60">1 hour before</NativeSelectOption>
                      <NativeSelectOption value="1440">24 hours before</NativeSelectOption>
                    </NativeSelect>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="details">Details</FieldLabel>
                    <Textarea id="details" name="details" maxLength={5000} defaultValue={current?.details} />
                  </Field>
                  {error && (
                    <p role="alert" className="text-destructive text-sm">
                      {error}
                    </p>
                  )}
                  <DialogFooter>
                    {current && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button type="button" variant="destructive">
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete this event?</AlertDialogTitle>
                            <AlertDialogDescription>This also removes its reminder.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              variant="destructive"
                              onClick={() => save({ ...current, action: "delete" })}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                    <Button type="submit" disabled={pending}>
                      {pending ? "Saving…" : "Save event"}
                    </Button>
                  </DialogFooter>
                </FieldGroup>
              </form>
            </DialogContent>
          )}
        </Dialog>
      </div>
    </div>
  );
}
