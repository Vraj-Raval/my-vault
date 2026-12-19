import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: true,
  },
};

import Link from "next/link";

import { Clock3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function Page() {
  return (
    <div className="vault-auth flex min-h-[65dvh] items-center justify-center p-4">
      <Empty className="vault-frame max-w-lg py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Clock3 />
          </EmptyMedia>
          <EmptyTitle>
            <h1 className="text-2xl font-semibold tracking-tight">Coming soon</h1>
          </EmptyTitle>
          <EmptyDescription>
            This section is still in development. The rest of your workspace is available.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href="/dashboard/default" prefetch={false} replace>
            Return to Today
          </Link>
        </Button>
      </Empty>
    </div>
  );
}
