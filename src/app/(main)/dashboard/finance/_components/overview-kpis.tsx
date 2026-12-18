import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { money, type Total } from "./money";

export function OverviewKpis({ totals, today = false }: { totals: Total[] | null; today?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{today ? "Money this month" : "Monthly summary"}</CardTitle>
        {today && (
          <CardAction>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/finance">Open Money</Link>
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {!totals && <p role="alert">Could not load your money summary.</p>}
        {totals?.length === 0 && <p className="text-muted-foreground">No entries this month.</p>}
        {totals?.map(({ currency, income, expense }) => (
          <dl key={currency} className="grid gap-3 sm:grid-cols-3">
            {(
              [
                ["Income", income],
                ["Expenses", expense],
                ["Net balance", income - expense],
              ] as const
            ).map(([label, amount]) => (
              <div key={label} className="min-w-0">
                <dt className="text-muted-foreground text-sm">
                  {label} · {currency}
                </dt>
                <dd className="font-semibold text-xl tracking-tight tabular-nums wrap-anywhere">
                  {money(amount, currency)}
                </dd>
              </div>
            ))}
          </dl>
        ))}
      </CardContent>
    </Card>
  );
}
