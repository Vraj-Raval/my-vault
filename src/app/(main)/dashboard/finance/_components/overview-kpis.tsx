import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { money, type Total } from "./money";

export function OverviewKpis({ totals, today = false }: { totals: Total[] | null; today?: boolean }) {
  return (
    <Card className="vault-feature">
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
          <dl key={currency} className="grid grid-cols-2 gap-4 sm:grid-cols-[1.3fr_1fr_1fr]">
            {(
              [
                ["Net balance", income - expense],
                ["Income", income],
                ["Expenses", expense],
              ] as const
            ).map(([label, amount]) => (
              <div key={label} className="min-w-0 first:col-span-full sm:first:col-span-1">
                <dt className="text-sm opacity-80">
                  {label} · {currency}
                </dt>
                <dd
                  className={
                    label === "Net balance"
                      ? "mt-1 font-semibold text-3xl tracking-tight tabular-nums wrap-anywhere"
                      : "mt-1 font-medium text-xl tracking-tight tabular-nums wrap-anywhere"
                  }
                >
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
