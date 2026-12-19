import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

import { KpiCards } from "./_components/kpi-cards";
import { OpportunitiesSection } from "./_components/opportunities-section";
import { PipelineActivity } from "./_components/pipeline-activity";
import { TaskReminders } from "./_components/task-reminders";

export const metadata: Metadata = {
  title: "Open Source CRM Dashboard with shadcn/ui",
  description:
    "Explore an open source CRM dashboard with pipeline activity, opportunities, sales performance, and task reminders.",
  alternates: {
    canonical: "/dashboard/crm",
  },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <header className="vault-feature flex flex-wrap items-center justify-between gap-4 rounded-xl p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Sales pipeline</h1>
        <nav className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <a href="#PipelineActivity">Activity</a>
          </Button>
          <Button asChild size="sm">
            <a href="#TaskReminders">Reminders</a>
          </Button>
          <Button asChild size="sm">
            <a href="#OpportunitiesSection">Opportunities</a>
          </Button>
        </nav>
      </header>
      <KpiCards />
      <section id="PipelineActivity" className="min-w-0">
        <PipelineActivity />
      </section>
      <section id="TaskReminders" className="min-w-0">
        <TaskReminders />
      </section>
      <section id="OpportunitiesSection" className="min-w-0">
        <OpportunitiesSection />
      </section>
    </div>
  );
}
