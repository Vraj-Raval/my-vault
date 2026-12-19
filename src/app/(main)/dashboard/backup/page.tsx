"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Download, FileLock2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type Preview = { counts: Record<string, number>; exportedAt: string };

export default function Page() {
  const router = useRouter();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function restore() {
    if (!file || busy) return;
    if (file.size > 10 * 1024 * 1024) return setMessage("Choose a backup up to 10 MB.");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/dashboard/backup/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Vault-Restore": preview ? "confirm" : "preview" },
        body: file,
      });
      const result = await response.json();
      if (!response.ok) return setMessage(result.error);
      if (!preview) return setPreview(result);
      const count = Object.values(preview.counts).reduce((sum, n) => sum + n, 0);
      setMessage(`Restored ${result.added} records. Skipped ${count - result.added} existing records.`);
      setPreview(null);
      router.refresh();
    } catch {
      setMessage("Could not confirm the result. Sign in and retry. Existing records will be skipped.");
    } finally {
      setBusy(false);
    }
  }

  const action = preview ? "Confirm restore" : "Preview backup";
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <h1 className="font-semibold text-2xl tracking-tight">Backup and restore</h1>
      <div className="vault-frame flex items-start gap-4">
        <FileLock2 className="size-6 shrink-0 text-primary" />
        <div>
          <h2 className="font-semibold">Keep your copy private</h2>
          <p className="text-muted-foreground text-sm">
            The JSON file contains unencrypted personal and financial records. Account credentials and uploaded files
            are excluded.
          </p>
        </div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card className="vault-feature">
          <CardHeader>
            <Download className="mb-4 size-7" />
            <CardTitle>Download a backup</CardTitle>
            <CardDescription>
              Includes projects, tasks, notes, calendar events, money entries, goals, wishes, job applications, bike
              records, subscriptions, renewals, habits, check-ins, learning items and weekly reviews.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <a href="/dashboard/export" download>
                Download JSON
              </a>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Upload className="mb-4 size-7 text-primary" />
            <CardTitle>Restore missing records</CardTitle>
            <CardDescription>
              Choose a backup from this account. Existing records stay unchanged, including edits made after export.
              Preview sends the file to My Vault for validation. Nothing is imported until you confirm.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field>
              <FieldLabel htmlFor="backup">JSON backup (up to 10 MB)</FieldLabel>
              <Input
                id="backup"
                type="file"
                accept=".json,application/json"
                disabled={busy}
                onChange={(event) => {
                  setPreview(null);
                  setMessage("");
                  setFile(event.target.files?.[0] ?? null);
                }}
              />
            </Field>
            {preview && (
              <div className="space-y-2">
                <p>Exported {new Date(preview.exportedAt).toLocaleString()}</p>
                <dl className="divide-y">
                  {Object.entries(preview.counts).map(([key, count]) => (
                    <div key={key} className="flex justify-between py-1">
                      <dt className="capitalize">{key.replace("_", " ")}</dt>
                      <dd>{count}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <Button disabled={!file || busy} onClick={restore}>
              {busy ? "Working…" : action}
            </Button>
            <p role="status">{message}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
