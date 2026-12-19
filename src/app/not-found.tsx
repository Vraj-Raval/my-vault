"use client";

import Link from "next/link";

import { Compass } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function NotFound() {
  return (
    <div className="vault-auth flex min-h-dvh items-center justify-center p-4">
      <Empty className="vault-frame max-w-lg py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Compass />
          </EmptyMedia>
          <EmptyTitle>
            <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
          </EmptyTitle>
          <EmptyDescription>This address may have changed. Return to Today to find your workspace.</EmptyDescription>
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
