import Link from "next/link";

import { cn } from "cn";
import { ArrowUpRight, CalendarDays, CircleCheck, ListChecks, type LucideIcon, Timer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Metrics = {
  tasks: number | null;
  overdue: number;
  completed: number;
  events: number | null;
  nextEvent?: string;
  routines?: { checked: number; total: number };
  reminders: number | null;
  due: number;
};

export function MetricCards({ tasks, overdue, completed, events, nextEvent, routines, reminders, due }: Metrics) {
  const cards: {
    label: string;
    value?: number | string | null;
    detail: string;
    href: string;
    icon: LucideIcon;
    tone: string;
    alert?: string;
  }[] = [
    {
      label: "Open tasks",
      value: tasks,
      detail: completed + " completed today",
      alert: overdue ? overdue + " overdue" : undefined,
      href: "/dashboard/tasks",
      icon: CircleCheck,
      tone: "bg-sky-500/10 text-sky-600",
    },
    {
      label: "Events",
      value: events,
      detail: nextEvent ? "Next " + nextEvent : "Today and next 7 days",
      href: "/dashboard/calendar",
      icon: CalendarDays,
      tone: "bg-violet-500/10 text-violet-500",
    },
    {
      label: "Daily habits",
      value: routines ? routines.checked + " / " + routines.total : null,
      detail: routines?.total && routines.checked === routines.total ? "All checked in" : "Checked in today",
      href: "/dashboard/habits",
      icon: ListChecks,
      tone: "bg-emerald-500/10 text-emerald-600",
    },
    {
      label: "Reminders",
      value: reminders,
      detail: "Due by next week",
      alert: due ? due + " due" : undefined,
      href: "#agenda",
      icon: Timer,
      tone: "bg-amber-500/10 text-amber-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      {cards.map(({ label, value, detail, href, icon: Icon, tone, alert }) => (
        <Link
          key={label}
          href={href}
          className="vault-lift group min-w-0 rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card
            className={cn(
              "h-full gap-3 transition-shadow group-hover:ring-primary/40",
              href === "/dashboard/tasks" && "vault-feature",
            )}
          >
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-lg",
                    href === "/dashboard/tasks" ? "bg-card/15" : tone,
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="text-sm">{label}</span>
              </CardTitle>
              <CardAction className="hidden sm:block">
                <ArrowUpRight className="size-4 opacity-75" aria-hidden />
              </CardAction>
            </CardHeader>
            <CardContent className="mt-auto flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-3xl leading-none tracking-tight tabular-nums">
                  {value ?? "\u2014"}
                </span>
                {alert && value != null && (
                  <Badge variant={href === "/dashboard/tasks" ? "secondary" : "destructive"}>{alert}</Badge>
                )}
              </div>
              <p className="text-xs opacity-80">{value == null ? "Unavailable" : detail}</p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
