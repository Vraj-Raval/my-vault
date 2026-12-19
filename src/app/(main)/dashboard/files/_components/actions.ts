"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUserId } from "@/server/auth";

import {
  AVATAR_FOLDER,
  type DirectoryListing,
  FOLDER_PLACEHOLDER,
  formatBytes,
  MAX_FILE_SIZE_BYTES,
  STORAGE_BUCKET,
  STORAGE_QUOTA_BYTES,
  type StorageUsage,
  sanitizeRelativeFolder,
  sanitizeSegment,
  type VaultFileItem,
  type VaultFolderItem,
} from "./storage";

type ActionResult<T = undefined> = T extends undefined
  ? { ok: true } | { ok: false; error: string }
  : { ok: true; data: T } | { ok: false; error: string };

const MAX_DEPTH = 10;
const PAGE_SIZE = 1000;

function isUnsafeRelative(path: string): boolean {
  if (!path) return false;
  if (path.startsWith("/") || path.includes("\\") || path.includes("\0")) return true;
  return path.split("/").some((segment) => segment === ".." || segment === "." || segment.length === 0);
}

function buildUserPrefix(userId: string, relativeFolder: string): string {
  return relativeFolder ? `${userId}/${relativeFolder}` : userId;
}

function buildUserObjectPath(userId: string, relativePath: string): string | null {
  if (!relativePath || isUnsafeRelative(relativePath)) return null;
  return `${userId}/${relativePath}`;
}

function readObjectSize(metadata: Record<string, unknown> | null | undefined): number {
  const raw = metadata?.size;
  return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : 0;
}

function readObjectMime(metadata: Record<string, unknown> | null | undefined): string {
  const raw = metadata?.mimetype;
  return typeof raw === "string" ? raw : "";
}

async function listAllInPrefix(supabase: Awaited<ReturnType<typeof createClient>>, prefix: string) {
  const items: Array<{
    id: string | null;
    name: string;
    updated_at: string | null;
    metadata: Record<string, unknown> | null;
  }> = [];

  let offset = 0;
  while (true) {
    const { data, error } = await supabase.storage.from(STORAGE_BUCKET).list(prefix, {
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) return { error: error.message, items: [] };
    if (!data || data.length === 0) break;
    items.push(...data);
    if (data.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return { error: null, items };
}

async function walkUserStorage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  prefix: string,
  depth = 0,
): Promise<{ error: string | null; usedBytes: number; fileCount: number; folderCount: number; objectPaths: string[] }> {
  if (depth > MAX_DEPTH) {
    return { error: null, usedBytes: 0, fileCount: 0, folderCount: 0, objectPaths: [] };
  }

  const { error, items } = await listAllInPrefix(supabase, prefix);
  if (error) {
    return { error, usedBytes: 0, fileCount: 0, folderCount: 0, objectPaths: [] };
  }

  let usedBytes = 0;
  let fileCount = 0;
  let folderCount = 0;
  const objectPaths: string[] = [];

  for (const item of items) {
    if (!item.id) {
      folderCount += 1;
      const nested = await walkUserStorage(supabase, `${prefix}/${item.name}`, depth + 1);
      if (nested.error) return nested;
      usedBytes += nested.usedBytes;
      fileCount += nested.fileCount;
      folderCount += nested.folderCount;
      objectPaths.push(...nested.objectPaths);
    } else {
      const fullPath = `${prefix}/${item.name}`;
      objectPaths.push(fullPath);
      if (item.name !== FOLDER_PLACEHOLDER) {
        fileCount += 1;
        usedBytes += readObjectSize(item.metadata);
      }
    }
  }

  return { error: null, usedBytes, fileCount, folderCount, objectPaths };
}

export async function getStorageUsage(): Promise<ActionResult<StorageUsage>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to view storage usage." };

  const supabase = await createClient();
  const walk = await walkUserStorage(supabase, userId);
  if (walk.error) return { ok: false, error: walk.error };

  return {
    ok: true,
    data: {
      usedBytes: walk.usedBytes,
      fileCount: walk.fileCount,
      folderCount: walk.folderCount,
      quotaBytes: STORAGE_QUOTA_BYTES,
      maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
    },
  };
}

export async function listVaultDirectory(rawFolder = ""): Promise<ActionResult<DirectoryListing>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to view your files." };

  const folder = sanitizeRelativeFolder(rawFolder);
  if (rawFolder && isUnsafeRelative(rawFolder)) {
    return { ok: false, error: "Invalid folder path." };
  }

  const supabase = await createClient();
  const prefix = buildUserPrefix(userId, folder);
  const [listing, walk] = await Promise.all([listAllInPrefix(supabase, prefix), walkUserStorage(supabase, userId)]);

  if (listing.error) return { ok: false, error: listing.error };
  if (walk.error) return { ok: false, error: walk.error };

  const folders: VaultFolderItem[] = [];
  const files: VaultFileItem[] = [];

  for (const item of listing.items) {
    if (!item.id) {
      if (!folder && item.name === AVATAR_FOLDER) continue;
      const relativePath = folder ? `${folder}/${item.name}` : item.name;
      folders.push({ name: item.name, relativePath });
    } else if (item.name !== FOLDER_PLACEHOLDER) {
      const relativePath = folder ? `${folder}/${item.name}` : item.name;
      files.push({
        id: item.id,
        name: item.name,
        path: `${userId}/${relativePath}`,
        relativePath,
        size: readObjectSize(item.metadata),
        mimeType: readObjectMime(item.metadata),
        updatedAt: item.updated_at,
      });
    }
  }

  files.sort((a, b) => a.name.localeCompare(b.name));
  folders.sort((a, b) => a.name.localeCompare(b.name));

  return {
    ok: true,
    data: {
      folder,
      folders,
      files,
      usage: {
        usedBytes: walk.usedBytes,
        fileCount: walk.fileCount,
        folderCount: walk.folderCount,
        quotaBytes: STORAGE_QUOTA_BYTES,
        maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
      },
    },
  };
}

const folderInputSchema = z.object({
  parentFolder: z.string().max(400),
  name: z.string().min(1).max(120),
});

export async function createVaultFolder(input: unknown): Promise<ActionResult<{ relativePath: string }>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to create folders." };

  const parsed = folderInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid folder name." };

  if (parsed.data.parentFolder && isUnsafeRelative(parsed.data.parentFolder)) {
    return { ok: false, error: "Invalid parent folder." };
  }

  const folderName = sanitizeSegment(parsed.data.name);
  if (!folderName) return { ok: false, error: "Enter a valid folder name." };

  const parent = sanitizeRelativeFolder(parsed.data.parentFolder);
  const relativePath = parent ? `${parent}/${folderName}` : folderName;
  const placeholderPath = `${userId}/${relativePath}/${FOLDER_PLACEHOLDER}`;

  const supabase = await createClient();
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(placeholderPath, new Uint8Array(), {
    contentType: "application/octet-stream",
    upsert: false,
  });

  if (error) {
    if (error.message.toLowerCase().includes("already exists")) {
      return { ok: false, error: "A folder with that name already exists here." };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true, data: { relativePath } };
}

const prepareUploadSchema = z.object({
  folder: z.string().max(400),
  fileName: z.string().min(1).max(200),
  fileSize: z.number().int().positive(),
});

export async function prepareUpload(input: unknown): Promise<ActionResult<{ path: string; fileName: string }>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to upload files." };

  const parsed = prepareUploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a valid non-empty file to upload." };

  if (parsed.data.fileSize > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: `File exceeds the ${formatBytes(MAX_FILE_SIZE_BYTES)} per-file limit.` };
  }

  if (parsed.data.folder && isUnsafeRelative(parsed.data.folder)) {
    return { ok: false, error: "Invalid destination folder." };
  }

  const safeFileName = sanitizeSegment(parsed.data.fileName);
  if (!safeFileName || safeFileName === FOLDER_PLACEHOLDER) {
    return { ok: false, error: "That file name is not allowed." };
  }

  const supabase = await createClient();
  const walk = await walkUserStorage(supabase, userId);
  if (walk.error) return { ok: false, error: walk.error };

  if (walk.usedBytes + parsed.data.fileSize > STORAGE_QUOTA_BYTES) {
    const remaining = Math.max(0, STORAGE_QUOTA_BYTES - walk.usedBytes);
    return {
      ok: false,
      error: `Not enough storage left (${formatBytes(remaining)} remaining of ${formatBytes(STORAGE_QUOTA_BYTES)}).`,
    };
  }

  const folder = sanitizeRelativeFolder(parsed.data.folder);
  const relativePath = folder ? `${folder}/${safeFileName}` : safeFileName;
  return { ok: true, data: { path: `${userId}/${relativePath}`, fileName: safeFileName } };
}

const renameSchema = z.object({
  relativePath: z.string().min(1).max(500),
  newName: z.string().min(1).max(120),
});

export async function renameVaultFile(input: unknown): Promise<ActionResult> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to rename files." };

  const parsed = renameSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid file name." };

  const fromPath = buildUserObjectPath(userId, parsed.data.relativePath);
  if (!fromPath) return { ok: false, error: "Invalid file path." };

  const nextName = sanitizeSegment(parsed.data.newName);
  if (!nextName || nextName === FOLDER_PLACEHOLDER) {
    return { ok: false, error: "Enter a valid file name." };
  }

  const segments = parsed.data.relativePath.split("/");
  segments[segments.length - 1] = nextName;
  const toPath = buildUserObjectPath(userId, segments.join("/"));
  if (!toPath) return { ok: false, error: "Invalid destination name." };
  if (fromPath === toPath) return { ok: true };

  const supabase = await createClient();
  const { error } = await supabase.storage.from(STORAGE_BUCKET).move(fromPath, toPath);
  if (error) return { ok: false, error: error.message };

  return { ok: true };
}

export async function deleteVaultFile(relativePath: string): Promise<ActionResult> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to delete files." };

  const fullPath = buildUserObjectPath(userId, relativePath);
  if (!fullPath) return { ok: false, error: "Invalid file path." };

  const supabase = await createClient();
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([fullPath]);
  if (error) return { ok: false, error: error.message };

  return { ok: true };
}

export async function deleteVaultFolder(relativeFolder: string): Promise<ActionResult<{ deleted: number }>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to delete folders." };

  const fullPrefix = buildUserObjectPath(userId, relativeFolder);
  if (!fullPrefix) return { ok: false, error: "Invalid folder path." };

  const supabase = await createClient();
  const walk = await walkUserStorage(supabase, fullPrefix);
  if (walk.error) return { ok: false, error: walk.error };

  if (walk.objectPaths.length === 0) {
    return { ok: true, data: { deleted: 0 } };
  }

  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove(walk.objectPaths);
  if (error) return { ok: false, error: error.message };

  return { ok: true, data: { deleted: walk.objectPaths.length } };
}

export async function getFileSignedUrl(
  relativePath: string,
  options?: { download?: boolean },
): Promise<ActionResult<{ url: string; fileName: string }>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Sign in to access files." };

  const fullPath = buildUserObjectPath(userId, relativePath);
  if (!fullPath) return { ok: false, error: "Invalid file path." };

  const fileName = relativePath.split("/").pop() ?? "file";
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(fullPath, options?.download ? 60 : 300, options?.download ? { download: fileName } : undefined);

  if (error || !data?.signedUrl) {
    return { ok: false, error: error?.message ?? "Could not create a download link." };
  }

  return { ok: true, data: { url: data.signedUrl, fileName } };
}
