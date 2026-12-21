"use client";
import { Select, TimePicker, Switch } from "./ui/Kit";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logout, changePassword } from "@/app/auth";
import { updateProfile, exportData, restoreData } from "@/app/settings/actions";
import type { Preferences } from "@/lib/preferences";
export function Account({
  user,
}: {
  user: {
    username: string;
    name: string;
    timezone: string;
    preferences: Preferences;
  };
}) {
  const router = useRouter(),
    p = user.preferences;
  const [feedback, say] = useState(""),
    [busy, set] = useState(false);
  async function run(action: () => Promise<string>) {
    set(true);
    say("");
    try {
      const status = await action();
      if (status === "Done") router.push("/today");
      else say(status);
    } catch {
      say("Unable to complete. Try again.");
    } finally {
      set(false);
    }
  }
  return (
    <>
      <details className="glass">
        <summary>Account</summary>
        <form action={logout}>
          <button>Sign out</button>
        </form>
        <form action={changePassword}>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              name="current"
              required
            />
          </label>
          <label>
            New password · 12+ characters
            <input
              type="password"
              autoComplete="new-password"
              name="new"
              minLength={12}
              maxLength={256}
              required
            />
          </label>
          <button>Change password</button>
        </form>
      </details>
      <details className="glass">
        <summary>Preferences</summary>
        <form action={(f) => run(() => updateProfile(f))}>
          <label>
            Display name
            <input name="name" defaultValue={user.name} required />
          </label>
          <label>
            Username
            <input name="username" defaultValue={user.username} required />
          </label>
          <label>
            Current password if changing username
            <input
              type="password"
              autoComplete="current-password"
              name="confirm"
            />
          </label>
          <label>
            Timezone
            <input name="timezone" defaultValue={user.timezone} required />
          </label>
          <label>
Greeting<Select name="greeting" defaultValue={p.greeting}>{['Time of day','Hello','Welcome'].map(n=><option key={n}>{n}</option>)}</Select></label>
<label>Home page<Select name="home" defaultValue={p.home}>{['today','tasks','habits','journey','study','finance','jobs','review','rdr'].map(n=><option key={n}>{n}</option>)}</Select></label>
{(['badges','calm','breathing','audio'] as const).map((key,i)=><label key={key}><Switch name={key} defaultChecked={p[key]}/> {['Nav badges','Calm mode','Breathe with the scene','Soft completion sounds'][i]}</label>)}
<label>Start of week
            <Select name="weekStart" defaultValue={p.weekStart}>
              <option>Monday</option>
              <option>Sunday</option>
            </Select>
          </label>
          <label>
            Weekly application target
            <input
              type="number"
              name="weeklyTarget"
              defaultValue={p.weeklyTarget}
              min="1"
              max="500"
            />
          </label>
          <label>
            Monthly freezes per habit
            <input
              type="number"
              min="0"
              max="10"
              name="freezes"
              defaultValue={p.freezes}
            />
          </label>
          <label>
            Quiet hours begin
            <TimePicker name="quietStart" defaultValue={p.quietStart} />
          </label>
          <label>
            Quiet hours end
            <TimePicker name="quietEnd" defaultValue={p.quietEnd} />
          </label>
          <label>
            Show scene
            <Switch name="scene" defaultChecked={p.scene} />
          </label>
          <button disabled={busy}>Save preferences</button>
        </form>
      </details>
      <details className="glass">
        <summary>Data & backups</summary>
        <p>
          Keep this file private. Restoring replaces all planner records with a
          signed export for this account. Deleting clears planner records and
          resets themes. Your account remains.
        </p>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              const url = URL.createObjectURL(
                  new Blob([await exportData()], { type: "application/json" }),
                ),
                a = document.createElement("a");
              a.href = url;
              a.download = "lifeos-backup.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
              return "Export ready.";
            })
          }
        >
          Export backup
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void run(async () => {
              const file = f.get("file") as File;
              if (file.size > 8000000) return "File larger than 8 MB.";
              return restoreData(
                String(f.get("password")),
                String(f.get("confirmation")),
                file.name ? await file.text() : null,
              );
            });
          }}
        >
          <label>
            Restore file
            <input type="file" name="file" accept=".json" />
          </label>
          <label>
            Current password
            <input
              required
              type="password"
              autoComplete="current-password"
              name="password"
            />
          </label>
          <label>
            Type RESTORE with a file or DELETE ALL without a file
            <input required name="confirmation" autoComplete="off" />
          </label>
          <button disabled={busy}>Confirm replacement or deletion</button>
        </form>
      </details>
      <p role="status">{feedback}</p>
    </>
  );
}
