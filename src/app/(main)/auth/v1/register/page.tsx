import Link from "next/link";

import type { Metadata } from "next";

import { AppLogo } from "@/components/app-logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { RegisterForm } from "../../_components/register-form";

export const metadata: Metadata = {
  title: "Register | My Vault",
  description: "Create a My Vault account.",
  alternates: {
    canonical: "/auth/v1/register",
  },
};

export default function RegisterV1() {
  return (
    <main className="vault-auth grid min-h-dvh items-center gap-6 p-4 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
      <section className="vault-auth-panel hidden min-h-[calc(100dvh-4rem)] flex-col justify-between gap-10 rounded-3xl p-12 lg:flex">
        <div className="flex items-center gap-3 text-xl font-semibold">
          <AppLogo className="size-8" /> My Vault
        </div>
        <div className="flex max-w-lg flex-col gap-5">
          <p className="text-xs font-medium uppercase tracking-widest">Personal workspace</p>
          <h2 className="text-balance font-semibold text-5xl tracking-tight xl:text-6xl">
            A place for the plans you make.
          </h2>
          <p className="max-w-sm text-lg leading-relaxed opacity-85">
            Keep your notes, goals, money and schedule together in one private workspace.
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
              <h1 className="text-3xl font-semibold tracking-tight">Create your account</h1>
            </CardTitle>
            <CardDescription>Use your email to get started with My Vault.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <RegisterForm />
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/auth/v1/login" prefetch={false} className="font-semibold text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
