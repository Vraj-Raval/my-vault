import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

import Link from "next/link";

import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function page() {
  return (
    <div className="vault-auth flex min-h-dvh items-center justify-center p-4">
      <Empty className="vault-frame max-w-lg py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Lock />
          </EmptyMedia>
          <EmptyTitle>
            <h1 className="text-2xl font-semibold tracking-tight">Access restricted</h1>
          </EmptyTitle>
          <EmptyDescription>
            Your account does not have permission to open this page. Contact your administrator if you need access.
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
