import { Button } from "@/components/ui/button";

import { ChartAreaInteractive } from "./_components/chart-area-interactive";
import data from "./_components/data.json";
import { ProposalSectionsTable } from "./_components/proposal-sections-table/table";
import { SectionCards } from "./_components/section-cards";

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <header className="vault-feature flex flex-wrap items-center justify-between gap-4 rounded-xl p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Business overview</h1>
        <nav className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <a href="#ChartAreaInteractive">Traffic</a>
          </Button>
          <Button asChild size="sm">
            <a href="#ProposalSectionsTable">Proposals</a>
          </Button>
        </nav>
      </header>
      <SectionCards />
      <section id="ChartAreaInteractive" className="min-w-0">
        <ChartAreaInteractive />
      </section>
      <section id="ProposalSectionsTable" className="min-w-0">
        <ProposalSectionsTable data={data} />
      </section>
    </div>
  );
}
