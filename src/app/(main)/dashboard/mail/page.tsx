import Link from "next/link";

import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: true,
  },
};

export default function Page() {
  return (
    <div className="flex h-[calc(100dvh-var(--dashboard-header-height)-3rem)] min-h-96 flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-2xl tracking-tight font-semibold">Mail</h1>
          <p className="text-muted-foreground text-sm">Open the full workspace in a new tab for more room.</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/mail" prefetch={false} target="_blank" rel="noreferrer" aria-label="Open mail in new tab">
            Open <ExternalLink data-icon="inline-end" />
          </Link>
        </Button>
      </div>

      <iframe
        src="/mail"
        title="Mail preview"
        className="bg-background min-h-0 flex-1 rounded-xl border shadow-sm w-full"
      />
    </div>
  );
}
