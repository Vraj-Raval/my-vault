import { BookOpenCheck, Megaphone, Plus } from "lucide-react";
import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

import { AssignmentStatus } from "./_components/assignment-status";
import { ClassSchedule } from "./_components/class-schedule";
import { KpiCards } from "./_components/kpi-cards";
import { PerformanceHighlights } from "./_components/performance-highlights";
import { UpcomingEvents } from "./_components/upcoming-events";

export const metadata: Metadata = {
  title: "Open Source Education Dashboard with shadcn/ui",
  description:
    "Explore an open source education dashboard with class schedules, assignments, performance insights, and upcoming events.",
  alternates: {
    canonical: "/dashboard/academy",
  },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl tracking-tight">Academy Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            Good morning, Teacher. Here's a quick overview of today's activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:w-fit">
          <Button size="sm">
            <Megaphone />
            New Announcement
          </Button>
          <Button size="sm" variant="outline">
            <BookOpenCheck />
            Gradebook
          </Button>
          <Button size="sm" variant="outline">
            <Plus />
            Add Assignment
          </Button>
        </div>
      </div>

      <KpiCards />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,35%)]">
        <div className="grid min-w-0 gap-4">
          <AssignmentStatus />
          <PerformanceHighlights />
        </div>
        <aside className="grid min-w-0 gap-4">
          <ClassSchedule />
          <UpcomingEvents />
        </aside>
      </div>
    </div>
  );
}
