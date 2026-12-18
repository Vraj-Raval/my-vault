"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

type AuthResult = { ok: true; confirmationRequired?: boolean } | { ok: false; error: string };

export async function signInWithEmail(input: unknown): Promise<AuthResult> {
  const credentials = credentialsSchema.safeParse(input);
  if (!credentials.success) {
    return { ok: false, error: "Enter a valid email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials.data);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function signUpWithEmail(input: unknown): Promise<AuthResult> {
  const credentials = credentialsSchema.safeParse(input);
  if (!credentials.success) {
    return { ok: false, error: "Enter a valid email and password." };
  }

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    ...credentials.data,
    options: { emailRedirectTo: new URL("/auth/confirm", siteUrl).toString() },
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, confirmationRequired: !data.session };
}

export async function signOut(): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  return error ? { ok: false, error: error.message } : { ok: true };
}
