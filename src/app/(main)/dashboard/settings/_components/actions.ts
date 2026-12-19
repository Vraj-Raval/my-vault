"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { getStorageUsage } from "../../files/_components/actions";
import {
  ALLOWED_AVATAR_MIME_TYPES,
  AVATAR_FOLDER,
  formatBytes,
  MAX_AVATAR_SIZE_BYTES,
  STORAGE_BUCKET,
} from "../../files/_components/storage";

export type AccountDetails = {
  id: string;
  email: string;
  fullName: string;
  avatarPath: string | null;
  avatarUrl: string | null;
  emailConfirmed: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
};

type ActionResult<T = undefined> = T extends undefined
  ? { ok: true } | { ok: false; error: string }
  : { ok: true; data: T } | { ok: false; error: string };

const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Enter a display name.").max(80, "Use 80 characters or fewer."),
});

const passwordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters.").max(128, "Use 128 characters or fewer."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

const avatarMetaSchema = z.object({
  fileSize: z.number().int().positive(),
  mimeType: z.enum(ALLOWED_AVATAR_MIME_TYPES),
});

const MIME_TO_EXT: Record<(typeof ALLOWED_AVATAR_MIME_TYPES)[number], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function isValidAvatarPath(userId: string, value: unknown): value is string {
  if (typeof value !== "string") return false;
  const expectedPrefix = `${userId}/${AVATAR_FOLDER}/`;
  return value.startsWith(expectedPrefix) && !value.includes("..") && !value.includes("\\");
}

async function signAvatarUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  avatarPath: string | null,
): Promise<string | null> {
  if (!avatarPath) return null;
  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).createSignedUrl(avatarPath, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function getAccountDetails(): Promise<ActionResult<AccountDetails>> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return { ok: false, error: "Could not load your account details. Please refresh or sign in again." };
  }

  const user = data.user;
  const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const rawAvatar = user.user_metadata?.avatar_path;
  const avatarPath = isValidAvatarPath(user.id, rawAvatar) ? rawAvatar : null;
  const avatarUrl = await signAvatarUrl(supabase, avatarPath);

  return {
    ok: true,
    data: {
      id: user.id,
      email: user.email ?? "Account",
      fullName,
      avatarPath,
      avatarUrl,
      emailConfirmed: Boolean(user.email_confirmed_at),
      createdAt: user.created_at ?? null,
      lastSignInAt: user.last_sign_in_at ?? null,
    },
  };
}

export async function prepareAvatarUpload(input: unknown): Promise<ActionResult<{ path: string }>> {
  const parsed = avatarMetaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Choose a PNG, JPG, WebP, or GIF image." };
  }
  if (parsed.data.fileSize > MAX_AVATAR_SIZE_BYTES) {
    return { ok: false, error: `Profile photo must be ${formatBytes(MAX_AVATAR_SIZE_BYTES)} or smaller.` };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { ok: false, error: "Sign in to upload a profile photo." };
  }

  const usage = await getStorageUsage();
  if (!usage.ok) return { ok: false, error: usage.error };
  if (usage.data.usedBytes + parsed.data.fileSize > usage.data.quotaBytes) {
    return { ok: false, error: "Not enough storage space left in your 1 GB quota." };
  }

  const ext = MIME_TO_EXT[parsed.data.mimeType];
  return {
    ok: true,
    data: {
      path: `${data.user.id}/${AVATAR_FOLDER}/avatar-${Date.now()}.${ext}`,
    },
  };
}

export async function saveAvatarPath(
  path: string,
): Promise<ActionResult<{ avatarPath: string; avatarUrl: string | null }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { ok: false, error: "Sign in to update your profile photo." };
  }

  if (!isValidAvatarPath(data.user.id, path)) {
    return { ok: false, error: "Invalid profile photo path." };
  }

  const previous = data.user.user_metadata?.avatar_path;
  const { error: updateError } = await supabase.auth.updateUser({
    data: { avatar_path: path },
  });
  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  if (isValidAvatarPath(data.user.id, previous) && previous !== path) {
    await supabase.storage.from(STORAGE_BUCKET).remove([previous]);
  }

  const avatarUrl = await signAvatarUrl(supabase, path);
  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { avatarPath: path, avatarUrl } };
}

export async function removeAvatar(): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { ok: false, error: "Sign in to remove your profile photo." };
  }

  const previous = data.user.user_metadata?.avatar_path;
  const { error: updateError } = await supabase.auth.updateUser({
    data: { avatar_path: null },
  });
  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  if (isValidAvatarPath(data.user.id, previous)) {
    await supabase.storage.from(STORAGE_BUCKET).remove([previous]);
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid display name." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    data: { full_name: parsed.data.fullName },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function changePassword(input: unknown): Promise<ActionResult> {
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your new password and try again." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function signOutAllSessions(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "global" });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
