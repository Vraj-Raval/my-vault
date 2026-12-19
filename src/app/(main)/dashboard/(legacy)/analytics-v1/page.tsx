import { Button } from "@/components/ui/button";

import { ActionsManagerQueue } from "./_components/analytics-actions-manager-queue";
import { ActionsRiskLedger } from "./_components/analytics-actions-risk-ledger";
import { DriversCoverageTriage } from "./_components/analytics-drivers-coverage-triage";
import { DriversForecastTarget } from "./_components/analytics-drivers-forecast-target";
import { AnalyticsOverview } from "./_components/analytics-overview";

export default function Page() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <header className="vault-feature flex flex-wrap items-center justify-between gap-4 rounded-xl p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Revenue performance</h1>
        <nav className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <a href="#DriversForecastTarget">Forecast</a>
          </Button>
          <Button asChild size="sm">
            <a href="#ActionsRiskLedger">Risk ledger</a>
          </Button>
        </nav>
      </header>
      <AnalyticsOverview />

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <section id="DriversForecastTarget" className="min-w-0">
            <DriversForecastTarget />
          </section>
          <DriversCoverageTriage />
        </div>
        <ActionsManagerQueue />
      </div>

      <section id="ActionsRiskLedger" className="min-w-0">
        <ActionsRiskLedger />
      </section>
    </div>
  );
}
