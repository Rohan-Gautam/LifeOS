"use client";
import { useOptimistic, useState } from "react";
import { DndContext, useDraggable, useDroppable } from "@dnd-kit/core";
import { GripVertical, Flower2 } from "lucide-react";
import { putRecord } from "@/app/modules";
import {
  type Modules,
  type Entry,
  type Table,
  rupees,
  stages,
  tabs,
  pipeline,
} from "@/lib/modules";
import { shift } from "@/lib/time";
import type { Preferences } from "@/lib/preferences";
import type { Data } from "@/lib/core";
import {Remaining} from "./Personal"
import { RecordEditor, prompts } from "./Records";
type Props = { prefs: Preferences; page: number; today: string; core: Data };
function Lane({
  stage,
  children,
}: {
  stage: string;
  children: React.ReactNode;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: stage });
  return (
    <div
      className="lane"
      ref={setNodeRef}
      style={{ outline: isOver ? "2px solid var(--accent)" : "" }}
    >
      <h3>{stage}</h3>
      {children}
    </div>
  );
}
function Job({
  job,
  children,
}: {
  job: Entry<"job_applications">;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: job.id,
  });
  return (
    <article
      className="tile"
      style={
        transform
          ? {
              position: "relative",
              zIndex: 3,
              transform:
                "translate(" + transform.x + "px," + transform.y + "px)",
            }
          : {}
      }
    >
      <button
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        aria-label={"Move " + job.company}
        style={{ touchAction: "none" }}
      >
        <GripVertical size={15} />
        {job.company}
      </button>
      <b>{job.role}</b>
      <p>
        {job.location} {job.salary_range}
      </p>
      {job.follow_up_on && <small>Follow up · {job.follow_up_on}</small>}
      <p>{job.notes}</p>
      <div className="row">
        {job.url && (
          <a href={job.url} rel="noreferrer" target="_blank">
            Listing ↗
          </a>
        )}
        {children}
      </div>
    </article>
  );
}
export default function Workspace({
  prefs,
  data: source,
  page,
  today,
  core,
}: Props & { data: Modules }) {
  const [data, preview] = useOptimistic(
    source,
    (
      base,
      action: {
        table: Table;
        value: Record<string, unknown>;
        id: string;
        now: string;
      },
    ) => {
      const { table, value, id, now } = action;
      const rows = base[table];
      const record = { ...value, id, updated_at: now };
      return {
        ...base,
        [table]: [record, ...rows.filter((row) => row.id !== id)],
      };
    },
  );
  const [month, pick] = useState(today.slice(0, 7)),
    [message, say] = useState(""),
    [moving, move] = useState<{ id: string; stage: string }>();
  const {
    job_applications: jobs,
    study_topics: topics,
    study_sessions: sessions,
    leetcode_counters: lc,
    transactions: money,
    money_goals: jars,
    rdr_items: clients,
    reviews,
  } = data;
  const start = shift(
    today,
    -(
      (new Date(today).getUTCDay() + (prefs.weekStart === "Sunday" ? 0 : 6)) %
      7
    ),
  );
  const week = (date: string | null) => date && date >= start && date <= today;
  const applied = jobs.filter((j) => week(j.applied_on)).length,
    follow = jobs.filter(
      (j) =>
        j.follow_up_on &&
        j.follow_up_on <= today &&
        !["Offer", "Rejected"].includes(j.stage),
    ),
    sent = jobs.filter((j) => j.applied_on);
  const minutes = sessions
    .filter((s) => week(s.day_key))
    .reduce((n, s) => n + s.minutes, 0);
  const sum = (kind: string, rows = money) =>
    rows.reduce((n, r) => n + (r.kind === kind ? r.amount_paise : 0), 0);
  const monthly = money.filter((r) => r.day_key.startsWith(month)),
    income = sum("Income", monthly),
    spent = sum("Expense", monthly),
    saved = sum("Saving", monthly);
  const weekSummary = [
    core.tasks.filter((t) => week(t.completed)).length + " tasks done",
    core.logs.filter((l) => week(l.day_key) && l.level !== "freeze").length +
      " habit logs",
    minutes + " study minutes",
    applied + " applications",
    rupees(
      sum(
        "Saving",
        money.filter((r) => week(r.day_key)),
      ),
    ) + " saved",
    "Mood · " +
      (core.days
        .filter((d) => week(d.day_key))
        .sort((a, b) => a.day_key.localeCompare(b.day_key))
        .map((d) => d.mood)
        .join(" → ") || "No entries"),
  ];
  const dates = Array.from({ length: 84 }, (_, i) => shift(today, i - 83));
  function editor(table: Table, label: string, item?: { id: string }) {
    return (
      <RecordEditor
        key={table + (item?.id || "new")}
        table={table}
        label={label}
        today={table === "reviews" ? start : today}
        item={item}
        preview={preview}
        summary={weekSummary}
      />
    );
  }
  async function relocate(id: string, stage: string) {
    const job = jobs.find((j) => j.id === id);
    if (!job || job.stage === stage) return;
    move({ id, stage });
    try {
      if (
        !(await putRecord(
          "job_applications",
          {
            ...job,
            stage,
            applied_on: job.applied_on || (stage === "Saved" ? null : today),
          },
          id,
        ))
      )
        throw Error();
      say("Stage updated.");
    } catch {
      say("Unable to move. Please retry.");
    } finally {
      move(undefined);
    }
  }
  function bar(n: number, d: number) {
    return <progress value={Math.min(n, d)} max={Math.max(1, d)} />;
  }
  const chart = dates.map((day) =>
    sessions
      .filter((s) => s.day_key === day)
      .reduce((n, s) => n + s.minutes, 0),
  );
  const categories = Array.from(
    new Set(monthly.filter((t) => t.kind === "Expense").map((t) => t.category)),
  );
  let angle = 0;
  const colors = ["accent", "second", "third", "success", "warning", "danger"];
  const slices = categories.map((cat, i) => {
    const from = angle;
    angle +=
      (sum(
        "Expense",
        monthly.filter((t) => t.category === cat),
      ) /
        spent) *
      100;
    return "var(--" + colors[i % 6] + ") " + from + "% " + angle + "%";
  });
  return (
    <div className="modules">
      <div className="between">
        <h1>{tabs[page]}</h1>
        {
          [
            editor("job_applications", "Add application"),
            editor("study_topics", "Add topic"),
            editor("transactions", "Add transaction"),
            editor("rdr_items", "Add opportunity"),
            editor(
              "reviews",
              "Reflect on this week",
              reviews.find((r) => r.week_key === start),
            ),
          ][page]
        }
      </div>
      <Remaining label={['applications','topics','jars','opportunities','reflections'][page]} left={[Math.max(0,prefs.weeklyTarget-applied),topics.filter(t=>t.status!=='Mastered').length,jars.filter(j=>!j.target_paise||j.saved_paise<j.target_paise).length,clients.filter(c=>!['Delivered','Closed'].includes(c.stage)).length,reviews.some(r=>r.week_key===start)?0:1][page]} total={[prefs.weeklyTarget,topics.length,jars.length,clients.length,1][page]} onClick={()=>document.querySelector<HTMLButtonElement>('.modules>.between button')?.click()}/>
<p role="status">{message}</p>
      {page === 0 && (
        <>
          <section className="glass">
            <h2>
              {applied} / {prefs.weeklyTarget} applications this week
            </h2>
            {bar(applied, prefs.weeklyTarget)}
            <p>
              {Math.max(0, prefs.weeklyTarget - applied)} to target ·{" "}
              {follow.length} follow-ups due ·{" "}
              {Math.round(
                (sent.filter((j) => !["Applied", "Saved"].includes(j.stage))
                  .length /
                  Math.max(1, sent.length)) *
                  100,
              )}
              % response rate
            </p>
            {follow.map((j) => (
              <small key={j.id}>
                {j.company} · {j.follow_up_on}{" "}
              </small>
            ))}
          </section>
          {!jobs.length && <p>Save a role to begin your pipeline.</p>}
          <DndContext
            onDragEnd={({ active, over }) => {
              if (over) void relocate(String(active.id), String(over.id));
            }}
          >
            <div className="board">
              {stages.map((stage) => (
                <Lane stage={stage} key={stage}>
                  {jobs
                    .filter(
                      (j) =>
                        (moving?.id === j.id ? moving.stage : j.stage) ===
                        stage,
                    )
                    .map((j) => (
                      <Job key={j.id} job={j}>
                        {editor("job_applications", "Edit", j)}
                      </Job>
                    ))}
                </Lane>
              ))}
            </div>
          </DndContext>
          <section className="glass">
            <h2>Offers</h2>
            {jobs
              .filter((j) => j.stage === "Offer")
              .map((j) => (
                <p key={j.id}>
                  {j.company} · {j.salary_range} · {j.location} · {j.notes}
                </p>
              ))}
            {!jobs.some((j) => j.stage === "Offer") && (
              <p>Offers appear here for comparison.</p>
            )}
          </section>
        </>
      )}
      {page === 1 && (
        <>
          <div className="columns">
            <section className="glass">
              <h2>{minutes} min this week</h2>
              <div className="chart">
                {chart.slice(-7).map((n, i) => (
                  <i
                    key={i}
                    title={dates[i + 77] + " · " + n + " min"}
                    style={{
                      height:
                        Math.max(
                          3,
                          (n / Math.max(1, ...chart.slice(-7))) * 100,
                        ) + "%",
                    }}
                  />
                ))}
              </div>
              <p>Last 12 weeks</p>
              <div className="pixels study">
                {chart.map((n, i) => (
                  <i
                    key={i}
                    title={dates[i] + " · " + n + " min"}
                    style={{
                      background: "var(--success)",
                      opacity: n ? Math.min(1, 0.25 + n / 90) : 0.1,
                    }}
                  />
                ))}
              </div>
              {editor("study_sessions", "Log study time")}
            </section>
            <section className="glass">
              <h2>LeetCode</h2>
              {(["easy", "medium", "hard"] as const).map((k) => (
                <p className="between" key={k}>
                  {k}
                  <b>
                    {lc
                      .filter((r) => r.day_key === today)
                      .reduce((n, r) => n + r[k], 0)}{" "}
                    today · {lc.reduce((n, r) => n + r[k], 0)} total
                  </b>
                </p>
              ))}
              {editor("leetcode_counters", "Log problems")}
            </section>
          </div>
          <section className="glass">
            <h2>Focus garden</h2>
            <div className="row">
              {sessions.slice(0, 35).map((s) => (
                <span key={s.id} title={s.day_key + " · " + s.minutes + "m"}>
                  <Flower2 color="var(--second)" />
                </span>
              ))}
              {!sessions.length && <p>Log a session to grow a flower.</p>}
            </div>
            {sessions.slice(0, 7).map((s) => (
              <p key={s.id}>
                {s.day_key} · {s.minutes}m {s.note}
              </p>
            ))}
          </section>
          <section className="glass">
            <h2>Study plan</h2>
            {!topics.length && <p>Add a topic above.</p>}
            {topics.map((t) => (
              <div key={t.id} className="between">
                <div>
                  <b>{t.title}</b>
                  <p>
                    {t.area} · {t.status} · {t.confidence}/5 · Review{" "}
                    {shift(
                      t.updated_at.slice(0, 10),
                      [1, 3, 7, 21][statusesIndex(t.status)],
                    )}
                  </p>
                </div>
                {editor("study_topics", "Update", t)}
              </div>
            ))}
          </section>
        </>
      )}
      {page === 2 && (
        <>
          <section className="glass">
            <label>
              Month
              <input
                type="month"
                value={month}
                onChange={(e) => {
                  if (e.target.value) pick(e.target.value);
                }}
              />
            </label>
            <div className="columns">
              <div>
                <h2>{rupees(income)} income</h2>
                <p>
                  {rupees(spent)} spent · {rupees(saved)} saved
                </p>
                <h2>
                  {income ? Math.round((saved / income) * 100) + "%" : "—"}{" "}
                  savings rate
                </h2>
                <p>
                  Runway ·{" "}
                  {spent
                    ? (
                        jars.reduce((n, j) => n + j.saved_paise, 0) / spent
                      ).toFixed(1) + " months"
                    : "Add expenses to estimate"}
                </p>
              </div>
              <div className="row">
                {spent > 0 && (
                  <div
                    className="donut"
                    style={{
                      background: "conic-gradient(" + slices.join(",") + ")",
                    }}
                  />
                )}
                <div>
                  {categories.map((c, i) => (
                    <p key={c}>
                      <span style={{ color: "var(--" + colors[i % 6] + ")" }}>
                        ●
                      </span>{" "}
                      {c} ·{" "}
                      {rupees(
                        sum(
                          "Expense",
                          monthly.filter((r) => r.category === c),
                        ),
                      )}
                    </p>
                  ))}
                </div>
              </div>
            </div>
            <details>
              <summary>Expense trend</summary>
              {Array.from(new Set(money.map((r) => r.day_key.slice(0, 7))))
                .sort()
                .map((m) => {
                  const n = sum(
                    "Expense",
                    money.filter((r) => r.day_key.startsWith(m)),
                  );
                  return (
                    <div key={m}>
                      {m} · {rupees(n)}
                      {bar(n, sum("Expense"))}
                    </div>
                  );
                })}
            </details>
          </section>
          <section className="glass">
            <div className="between">
              <h2>Savings jars</h2>
              {editor("money_goals", "Add jar")}
            </div>
            <div className="tiles">
              {jars.map((j) => {
                const left = Math.max(0, j.target_paise - j.saved_paise),
                  months = j.deadline
                    ? Math.max(
                        1,
                        Math.ceil(
                          (Date.parse(j.deadline) - Date.parse(today)) /
                            2629800000,
                        ),
                      )
                    : 0;
                return (
                  <article className="tile" key={j.id}>
                    <div className="jar">
                      <div
                        style={{
                          height:
                            Math.min(
                              100,
                              (100 * j.saved_paise) /
                                Math.max(1, j.target_paise),
                            ) + "%",
                        }}
                      />
                    </div>
                    <h3>{j.name}</h3>
                    <p>
                      {rupees(j.saved_paise)} /{" "}
                      {j.target_paise ? rupees(j.target_paise) : "Set target"}
                    </p>
                    <p>
                      {!j.target_paise
                        ? "Choose a target to begin"
                        : !left
                          ? "Funded!"
                          : saved
                            ? Math.ceil(left / saved) + " months at this rate"
                            : "Log savings to estimate"}
                    </p>
                    {months > 0 && (
                      <p>
                        {rupees(Math.ceil(left / months))}/month by {j.deadline}
                      </p>
                    )}
                    {editor("money_goals", "Update jar", j)}
                  </article>
                );
              })}
            </div>
          </section>
          <section className="glass">
            <h2>Ledger</h2>
            {!monthly.length && <p>No entries this month.</p>}
            {monthly.map((r) => (
              <div key={r.id} className="between">
                <div>
                  {r.category} · {r.kind} · {rupees(r.amount_paise)}
                  <p>
                    {r.day_key} {r.note}
                  </p>
                </div>
                {editor("transactions", "Edit", r)}
              </div>
            ))}
          </section>
        </>
      )}
      {page === 3 && (
        <>
          <section className="glass">
            <h2>This week</h2>
            {clients
              .filter(
                (c) =>
                  c.next_action_on &&
                  c.next_action_on <= shift(start, 6) &&
                  !["Closed", "Delivered"].includes(c.stage),
              )
              .map((c) => (
                <p key={c.id}>
                  {c.next_action_on} · {c.name} · {c.next_action}
                </p>
              ))}
            <small>Open actions through {shift(start, 6)}</small>
          </section>
          {!clients.length && <p>Start with one lead or project.</p>}
          <div className="board">
            {pipeline.map((stage) => (
              <div className="lane" key={stage}>
                <h3>{stage}</h3>
                {clients
                  .filter((c) => c.stage === stage)
                  .map((c) => (
                    <article className="tile" key={c.id}>
                      <b>{c.name}</b>
                      <p>{rupees(c.value_paise)}</p>
                      <p>
                        {c.next_action_on} {c.next_action}
                      </p>
                      <p>{c.notes}</p>
                      {editor("rdr_items", "Edit", c)}
                    </article>
                  ))}
              </div>
            ))}
          </div>
        </>
      )}
      {page === 4 && (
        <>
          <section className="glass">
            <h2>Week of {start}</h2>
            <div className="tiles">
              {weekSummary.map((s) => (
                <h3 className="tile" key={s}>
                  {s}
                </h3>
              ))}
            </div>
          </section>
          <section className="glass">
            <h2>Past reflections</h2>
            {!reviews.length && <p>Save your first reflection above.</p>}
            {reviews.map((r) => (
              <details key={r.id}>
                <summary>{r.week_key}</summary>
                <p>{r.summary.join(" · ")}</p>
                {r.answers.map((a, i) => (
                  <div key={i}>
                    <b>{prompts[i]}</b>
                    <p>{a}</p>
                  </div>
                ))}
              </details>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
function statusesIndex(s: string) {
  return ["New", "Learning", "Review", "Mastered"].indexOf(s);
}
