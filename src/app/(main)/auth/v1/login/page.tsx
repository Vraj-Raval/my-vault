import Link from "next/link";

import type { Metadata } from "next";

import { AppLogo } from "@/components/app-logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { LoginForm } from "../../_components/login-form";

export const metadata: Metadata = {
  title: "Login | My Vault",
  description: "Sign in to My Vault.",
  alternates: {
    canonical: "/auth/v1/login",
  },
};

export default function LoginV1() {
  return (
    <main className="vault-auth grid min-h-dvh items-center gap-6 p-4 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
      <section className="vault-auth-panel hidden min-h-[calc(100dvh-4rem)] flex-col justify-between gap-10 rounded-3xl p-12 lg:flex">
        <div className="flex items-center gap-3 text-xl font-semibold">
          <AppLogo className="size-8" /> My Vault
        </div>
        <div className="flex max-w-lg flex-col gap-5">
          <p className="text-xs font-medium uppercase tracking-widest">Personal workspace</p>
          <h2 className="text-balance font-semibold text-5xl tracking-tight xl:text-6xl">
            Pick up where you left off.
          </h2>
          <p className="max-w-sm text-lg leading-relaxed opacity-85">
            See what is due today, check in on your habits and plan the week ahead.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 border-t border-current/25 pt-5 text-sm">
          <span>Daily tasks</span>
          <span>Money</span>
          <span>Weekly review</span>
        </div>
      </section>
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex items-center gap-2 text-xl font-semibold lg:hidden">
          <AppLogo className="size-7 text-primary" />
          My Vault
        </div>
        <Card className="gap-6 py-7 shadow-lg sm:px-4">
          <CardHeader>
            <CardTitle>
              <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
            </CardTitle>
            <CardDescription>Sign in to your My Vault workspace.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <LoginForm />
            <p className="text-sm text-muted-foreground">
              New to My Vault?{" "}
              <Link href="/auth/v1/register" prefetch={false} className="font-semibold text-primary hover:underline">
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
