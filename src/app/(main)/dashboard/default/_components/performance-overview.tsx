"use client";

import { useState } from "react";

import Link from "next/link";

import { eachDayOfInterval, format, startOfMonth, subDays } from "date-fns";
import { ArrowUpRight } from "lucide-react";
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import { type Currency, currencies, money } from "../../finance/_components/money";

const chartConfig = {
  income: { label: "Income", color: "var(--color-emerald-500)" },
  expense: { label: "Expenses", color: "var(--color-amber-500)" },
} satisfies ChartConfig;

export type DailyTotal = { date: string; currency: Currency; income: number; expense: number };

export function PerformanceOverview({ daily, now }: { daily: DailyTotal[] | null; now: Date }) {
  const [range, setRange] = useState("month");
  const [selected, setSelected] = useState("");
  const start = range === "month" ? startOfMonth(now) : subDays(now, Number(range) - 1);
  const first = format(start, "yyyy-MM-dd");
  const last = format(now, "yyyy-MM-dd");
  const available = daily?.filter((row) => row.date >= first && row.date <= last) ?? [];
  const currency =
    currencies.find((code) => code === selected) ??
    currencies.find((code) => available.some((row) => row.currency === code)) ??
    "INR";
  const rows = new Map(available.filter((row) => row.currency === currency).map((row) => [row.date, row]));
  let income = 0;
  let expense = 0;
  const chartData = eachDayOfInterval({ start, end: now }).map((date) => {
    const amounts = rows.get(format(date, "yyyy-MM-dd"));
    income += amounts?.income ?? 0;
    expense += amounts?.expense ?? 0;
    return { date: format(date, "d MMM"), income, expense };
  });

  return (
    <Card className="@container/card h-full min-w-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Cash flow</CardTitle>
          <CardDescription>Running totals through {format(now, "d MMM")}</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <NativeSelect
            size="sm"
            aria-label="Cash flow period"
            value={range}
            onChange={(e) => setRange(e.target.value)}
          >
            <NativeSelectOption value="month">This month</NativeSelectOption>
            <NativeSelectOption value="7">Last 7 days</NativeSelectOption>
            <NativeSelectOption value="30">Last 30 days</NativeSelectOption>
            <NativeSelectOption value="90">Last 90 days</NativeSelectOption>
          </NativeSelect>
          <NativeSelect
            size="sm"
            aria-label="Cash flow currency"
            value={currency}
            onChange={(e) => setSelected(e.target.value)}
          >
            {currencies.map((code) => (
              <NativeSelectOption key={code}>{code}</NativeSelectOption>
            ))}
          </NativeSelect>
          <Button asChild variant="outline" size="icon-sm">
            <Link href="/dashboard/finance" aria-label="Open Money">
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        {!daily ? (
          <p role="alert">Could not load cash flow.</p>
        ) : !rows.size ? (
          <Empty className="min-h-48">
            <EmptyHeader>
              <EmptyTitle>No {currency} transactions in this period</EmptyTitle>
              <EmptyDescription>Income and expenses from Money will appear here.</EmptyDescription>
            </EmptyHeader>
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/finance">Open Money</Link>
            </Button>
          </Empty>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3 @[440px]/card:grid-cols-3">
              {(
                [
                  ["Income", income, "var(--color-emerald-500)"],
                  ["Expenses", expense, "var(--color-amber-500)"],
                  ["Net balance", income - expense, null],
                ] as const
              ).map(([label, amount, color]) => (
                <div key={label} className="min-w-0">
                  <dt className="flex items-center gap-2 text-muted-foreground text-xs">
                    {color && <span className="size-2 rounded-full" style={{ backgroundColor: color }} />}
                    {label}
                  </dt>
                  <dd className="mt-1 wrap-anywhere font-semibold text-lg tracking-tight tabular-nums">
                    {money(amount, currency)}
                  </dd>
                </div>
              ))}
            </dl>
            <ChartContainer config={chartConfig} className="aspect-auto h-52 w-full">
              <ComposedChart accessibilityLayer data={chartData} margin={{ top: 8, left: 0, right: 12 }}>
                <defs>
                  <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-income)" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="var(--color-income)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeOpacity={0.6} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={28} tickMargin={8} />
                <YAxis
                  width={45}
                  tickLine={false}
                  axisLine={false}
                  tickCount={5}
                  tickFormatter={(value: number) => (value / 100).toLocaleString("en", { notation: "compact" })}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value, key) => (
                        <span>
                          {key === "income" ? "Income" : "Expenses"} {money(Number(value), currency)}
                        </span>
                      )}
                    />
                  }
                />
                <Area
                  dataKey="income"
                  type="stepAfter"
                  isAnimationActive={false}
                  fill="url(#incomeFill)"
                  stroke="var(--color-income)"
                  strokeWidth={2}
                  dot={chartData.length === 1}
                  fillOpacity={1}
                />
                <Line
                  dataKey="expense"
                  type="stepAfter"
                  isAnimationActive={false}
                  stroke="var(--color-expense)"
                  strokeWidth={2}
                  dot={chartData.length === 1}
                />
              </ComposedChart>
            </ChartContainer>
          </>
        )}
      </CardContent>
    </Card>
  );
}
