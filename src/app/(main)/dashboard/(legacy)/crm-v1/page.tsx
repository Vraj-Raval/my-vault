import { Button } from "@/components/ui/button";

import { recentLeadsData } from "./_components/crm.config";
import { InsightCards } from "./_components/insight-cards";
import { OperationalCards } from "./_components/operational-cards";
import { OverviewCards } from "./_components/overview-cards";
import { RecentLeadsTable } from "./_components/recent-leads-table/table";

export default function Page() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <header className="vault-feature flex flex-wrap items-center justify-between gap-4 rounded-xl p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Lead management</h1>
        <nav className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <a href="#InsightCards">Insights</a>
          </Button>
          <Button asChild size="sm">
            <a href="#OperationalCards">Operations</a>
          </Button>
          <Button asChild size="sm">
            <a href="#RecentLeadsTable">Recent leads</a>
          </Button>
        </nav>
      </header>
      <OverviewCards />
      <section id="InsightCards" className="min-w-0">
        <InsightCards />
      </section>
      <section id="OperationalCards" className="min-w-0">
        <OperationalCards />
      </section>
      <section id="RecentLeadsTable" className="min-w-0">
        <RecentLeadsTable data={recentLeadsData} />
      </section>
    </div>
  );
}
