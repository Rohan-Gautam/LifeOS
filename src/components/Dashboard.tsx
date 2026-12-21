"use client";
import { Select, DatePicker } from "./ui/Kit";
import { preview as previewData } from "@/lib/optimistic";
import {
  useOptimistic,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import dynamic from "next/dynamic";
import { tabs, type Modules } from "@/lib/modules";
const Workspace = dynamic(() => import("./Modules"), {
  loading: () => <section className="glass">Loading…</section>,
});
import {
  Plus,
  Check,
  Star,
  ChevronUp,
  Pencil,
  Sparkles,
  ArrowRight,
  Flame,
  Sprout,
} from "lucide-react";
import { mutate, type Action } from "@/app/actions";
import { type Data, type Task, parseTask, streak, suggest } from "@/lib/core";
import { dayKey, shift } from "@/lib/time";
import type { ThemeConfig } from "@/lib/theme";
import ThemeStudio, { type Library } from "./ThemeStudio";
import {scheduled,applyTheme} from "@/lib/theme"
import Link from "next/link"
import { useRouter } from "next/navigation";
import { paths } from "./Shell";
import { quiet, type Preferences } from "@/lib/preferences";
import { Account } from "./Account";
import { Scene } from "./Scene";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { Sortable } from "./Sortable";
import { Overview, Dial } from "./Overview";
import { Focus } from "./Focus";
const nav = ["Today", "Journey", "Tasks", "Habits", "Settings", ...tabs];
import {Capsule,Blocks,Customize,FocusMode,Remaining} from './Personal'
type Props = {follow:number;
  modules?: Modules;
  page: number;
  library: Library;
  data: Data;
  user: {
    preferences: Preferences;
    username: string;
    id: string;
    name: string;
    timezone: string;
    theme: ThemeConfig;
  };
  today: string;
  hour: number;
};
type Editor =
  "Task" | "Goal" | "Habit" | "Milestone" | "Close the day" | "Shortcuts";
export default function Dashboard({
  follow,modules,
  page,
  library,
  data: initial,
  user,
  today,
  hour,
}: Props) {
  const router = useRouter();
useEffect(()=>{
if(page===4)return
const sync=()=>applyTheme(scheduled(user.theme,user.timezone))
sync()
const timer=setInterval(sync,60000)
return()=>clearInterval(timer)
},[page,user.theme,user.timezone])
  const [data, optimistic] = useOptimistic(initial, previewData);
  const [filter, view] = useState("Inbox"),
    [editor, open] = useState<Editor>("Task"),
    [edit, select] = useState(""),
    [goal, link] = useState(""),
    [rough, reduce] = useState(false),
    [phase, preview] = useState(
      hour < 11 ? 0 : hour < 16 ? 1 : hour < 20 ? 2 : 3,
    ),
    [snoozed, snooze] = useState(false);
  const [toast, notify] = useState<{ msg: string; undo?: Action }>(),
    [pending, start] = useTransition(),
    dialog = useRef<HTMLDialogElement>(null);
  const { tasks, habits, logs, goals, steps, days, sessions } = data;
  const top = tasks.filter((t) => t.top === today),
    active = tasks.filter((t) => t.status !== "done"),
    wins = top.filter((t) => t.status === "done").length;
  const todayLogs = logs.filter((l) => l.day_key === today),
    total = sessions
      .filter((s) => s.day_key === today)
      .reduce((sum, s) => sum + s.minutes, 0);
  const day = days.find((d) => d.day_key === today),
    next = suggest(data, today);
  const score = Math.round(
    (50 * wins) / Math.max(1, top.length) +
      (30 * todayLogs.filter((l) => l.level !== "freeze").length) /
        Math.max(1, habits.length) +
      20 * Math.min(1, total / 50),
  );
  const current = tasks.find((t) => t.id === edit),
    habit = habits.find((h) => h.id === edit),
    target = goals.find((g) => g.id === edit);
  const go = useCallback(
    (i: number) => {
      if (page === 4 && i !== 4) {
        if (
          document.querySelector(".studio[data-dirty=true]") &&
          !confirm("Discard theme changes?")
        )
          return;
      }
      router.push(paths[i]);
      window.scrollTo(0, 0);
    },
    [page, router],
  );
  function show(kind: Editor, id = "", goal = "") {
    open(kind);
    select(id);
    link(goal);
    dialog.current?.showModal();
  }
  useEffect(() => {
    const theme = user.theme;
    document.documentElement.dataset.motion = theme.motion.level;
    function move(e: PointerEvent) {
      if (
        theme.motion.level === "off" ||
        !theme.motion.parallax ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const root = document.documentElement.style;
      const x = (e.clientX / innerWidth - 0.5) * 16,
        y = (e.clientY / innerHeight - 0.5) * 10;
      root.setProperty("--scene-x", x + "px");
      if (theme.background.image?.parallax) {
        root.setProperty("--px", x + "px");
        root.setProperty("--py", y + "px");
      }
    }
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [user.theme]);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => notify(undefined), 5000);
    return () => clearTimeout(timeout);
  }, [toast]);
  useEffect(() => {
    let prefix = false;
    function keys(e: KeyboardEvent) {
      if (
        dialog.current?.open ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      )
        return;
      const k = e.key.toLowerCase();
      if (((e.ctrlKey || e.metaKey) && k === "k") || k === "?") {
        e.preventDefault();
        show("Shortcuts");
      } else if (k === "q") show("Task");
      else if (prefix && "tjahs".includes(k)) go("tjahs".indexOf(k));
      prefix = k === "g";
    }
    const timer = setInterval(() => {
      if (dayKey(new Date(), user.timezone) !== today) location.reload();
    }, 60000);
    const capture = () => show("Task");
    window.addEventListener("capture", capture);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("capture", capture);
      clearInterval(timer);
      window.removeEventListener("keydown", keys);
    };
  }, [user.timezone, today, go]);
  async function save(a: Action, undo?: Action) {
    if (a.kind !== "focus") optimistic({ a, today, id: crypto.randomUUID() });
    try {
      const error = await mutate(a);
      if (error) {
        notify({ msg: error });
        return false;
      }
      notify({
        msg: a.kind === "day" && a.close ? "Day closed. Rest well." : "Saved",
        undo,
      });
      return true;
    } catch {
      notify({ msg: "Could not save. Check connection and retry." });
      return false;
    }
  }
  function send(a: Action, undo?: Action) {
if(user.preferences.audio&&!user.preferences.calm&&!quiet(String(hour).padStart(2,'0')+':00',user.preferences)&&['complete','log','mark'].includes(a.kind)){
const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain()
osc.frequency.value=660;gain.gain.value=.035;gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.14);osc.connect(gain).connect(ctx.destination);osc.onended=()=>void ctx.close();osc.start();osc.stop(ctx.currentTime+.16)
}
    start(async () => {
      await save(a, undo);
    });
  }
  function taskRow(t: Task) {
    const done = t.status === "done",
      pinned = t.top === today,
      idx = tasks.indexOf(t),
      label = goals.find((g) => g.id === t.goal_id);
    return (
      <Sortable key={t.id} id={t.id} done={done}>
        <button
          className={"check " + (done ? "primary" : "")}
          aria-label={(done ? "Reopen " : "Complete ") + t.title}
          onClick={() =>
            send(
              { kind: "complete", id: t.id, done: !done },
              { kind: "complete", id: t.id, done },
            )
          }
        >
          {done && <Check size={18} />}
        </button>
        <div className="grow">
          <b>{t.title}</b>
          <p>
            {label && (
              <span style={{ color: "var(--" + label.category + ")" }}>● </span>
            )}
            {[
              label?.title,
              t.due,
              t.estimate_min && t.estimate_min + "m",
              t.cue_text,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <button
          aria-label={(pinned ? "Unpin " : "Pin ") + t.title}
          onClick={() =>
            send({ kind: "pin", id: t.id, day: pinned ? null : today })
          }
        >
          <Star size={17} fill={pinned ? "var(--warning)" : "none"} />
        </button>
        <button
          aria-label={"Edit " + t.title}
          onClick={() => show("Task", t.id)}
        >
          <Pencil size={16} />
        </button>
        {page === 2 && idx > 0 && (
          <button
            aria-label={"Move up " + t.title}
            onClick={() => {
              const ids = tasks.map((x) => x.id);
              ids.splice(idx, 1);
              ids.splice(idx - 1, 0, t.id);
              send({ kind: "order", ids });
            }}
          >
            <ChevronUp size={16} />
          </button>
        )}
      </Sortable>
    );
  }
  function habitGrid(detail = false) {
    return (
      <div className="tiles">
        {habits.map((h) => {
          const history = logs.filter((l) => l.habit_id === h.id),
            level = todayLogs.find((l) => l.habit_id === h.id)?.level,
            stats = streak(history, today);
          function log(value: string) {
            send(
              {
                kind: "log",
                id: h.id,
                level: (level === value ? "clear" : value) as "full",
              },
              { kind: "log", id: h.id, level: (level || "clear") as "full" },
            );
          }
          const cells = Array.from({ length: detail ? 84 : 7 }, (_, i) =>
            shift(today, i - (detail ? 83 : 6)),
          );
          return (
            <article className="tile" key={h.id}>
              <button
                className={level ? "primary" : ""}
                aria-label={"Log " + h.title}
                onClick={() => log(rough ? "minimum" : "full")}
              >
                {level ? <Check size={17} /> : <Sprout size={17} />} {h.title}
              </button>
              <div className="dots">
                {cells.map((d) => (
                  <i
                    key={d}
                    title={d}
                    data-level={history.find((l) => l.day_key === d)?.level}
                  />
                ))}
              </div>
              <small>
                <Flame size={15} /> {stats.current} ·{" "}
                {level || h.minimum_version_text}
              </small>
              {detail && (
                <>
                  <p>{h.cue_text}</p>
                  <p>
                    Best {stats.best} ·{" "}
                    {Math.round(
                      (history.filter(
                        (l) =>
                          cells.includes(l.day_key) && l.level !== "freeze",
                      ).length /
                        84) *
                        100,
                    )}
                    % in 12 weeks
                  </p>
                </>
              )}
              <div className="row">
                <button onClick={() => log("minimum")}>Minimum</button>
                <button onClick={() => log("freeze")}>
                  Freeze ·{" "}
                  {Math.max(
                    0,
                    user.preferences.freezes -
                      history.filter(
                        (l) =>
                          l.level === "freeze" &&
                          l.day_key.startsWith(today.slice(0, 7)),
                      ).length,
                  )}
                </button>
                {detail && (
                  <button
                    aria-label={"Edit " + h.title}
                    onClick={() => show("Habit", h.id)}
                  >
                    <Pencil size={16} />
                  </button>
                )}
              </div>
            </article>
          );
        })}
        <button onClick={() => show("Habit")}>+ Add habit</button>
      </div>
    );
  }
  async function submit(f: FormData) {
    const get = (k: string) => String(f.get(k) || "").trim(),
      title = get("title"),
      id = edit || undefined,
      date = get("date") || null;
    let a: Action;
    if (editor === "Task") {
      const parsed = parseTask(title, today);
      a = {
        kind: "task",
        id,
        ...parsed,
        due: date || parsed.due,
        priority: Number(get("priority")) || parsed.priority,
        estimate_min: Number(get("minutes")) || parsed.estimate_min,
        cue_text: get("cue"),
        goal_id: get("goal") || null,
      };
    } else if (editor === "Goal")
      a = {
        kind: "goal",
        id,
        title,
        date,
        why: get("why"),
        category: get("category") as "career",
      };
    else if (editor === "Milestone") a = { kind: "step", goal, title, date };
    else if (editor === "Habit")
      a = { kind: "habit", id, title, min: get("min"), cue: get("cue") };
    else
      a = {
        kind: "day",
        mood: Number(get("mood")),
        energy: Number(get("energy")),
        note: get("note"),
        close: get("close") === "yes",
      };
    if (await save(a)) dialog.current?.close();
  }
  const year = today.slice(0, 4),
    first = year + "-01-01";
  return (
    <DndContext
      id="planner"
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) return;
        const ids = tasks.map((t) => t.id),
          from = ids.indexOf(String(active.id)),
          to = ids.indexOf(String(over.id));
        ids.splice(to, 0, ...ids.splice(from, 1));
        send({ kind: "order", ids });
      }}
    >
      <Capsule data={data} p={user.preferences} today={today} score={score} total={total} follow={follow} send={send}/>
{[1,2,3].includes(page)&&<Remaining label={['','milestones','tasks','habits'][page]} total={[0,steps.length,tasks.length,habits.length][page]} left={[0,steps.filter(s=>!s.done).length,active.length,Math.max(0,habits.length-todayLogs.length)][page]} onClick={()=>show(page===1?'Goal':page===2?'Task':'Habit')}/>}
{user.theme.background.mode === "scene" && (
        <div className="sky">
          <Scene scene={user.theme.background.scene} phase={phase} />
        </div>
      )}

      {page === 0 && (
        <>
          <section className={"glass hero "+(user.preferences.breathing?"breathe":"")}>
            {user.preferences.scene && (
              <Scene
                scene={user.theme.background.scene}
                phase={user.theme.background.scene.followTimeOfDay ? phase : 2}
              />
            )}
            <div className="intro">
              <small>
                {new Date(today).toLocaleDateString("en-GB", {
                  timeZone: "UTC",
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}{" "}
                · {total} min focused
              </small>
              <h1>
                {user.preferences.greeting==="Time of day"?"Good "+(hour<12?"morning":hour<17?"afternoon":"evening"):user.preferences.greeting},
                <br />
                <em>{user.name}.</em>
              </h1>
              <p>
                {rough
                  ? "One small step is enough."
                  : wins + " of " + top.length + " priorities complete"}
              </p>
              <div className="row">
                <button
                  className="primary"
                  onClick={() => show("Close the day")}
                >
                  {day?.closed_at ? "Day closed" : "Close the day"}
                </button>
                <FocusMode title={next.title} task={next.task||null} save={save} total={total} owner={user.id}/><button onClick={() => reduce(!rough)}>
                  {rough ? "Show all" : "Rough day?"}
                </button>
              </div>
            </div>
            <Dial value={score} />
            {user.preferences.scene && (
              <button
                className="phase"
                onClick={() => preview((phase + 1) % 4)}
              >
                {["Morning", "Noon", "Evening", "Night"][phase]} ↻
              </button>
            )}
          </section>
          <Blocks p={user.preferences} data={data}>{!rough && (
            <Overview data={data} total={total} today={today} go={go} />
          )}
          <div className="columns">
            <section className="glass priorities">
              <h2>{rough ? "One priority" : "Top 3 priorities"}</h2>
              {top.slice(0, rough ? 1 : 3).map(taskRow)}
              {top.length < (rough ? 1 : 3) && (
                <button
                  className="ghost"
                  onClick={() => {
                    go(2);
                    view("Inbox");
                  }}
                >
                  + Choose a priority
                </button>
              )}
              {!rough &&
                !top.length &&
                active.slice(0, 2).map((t) => (
                  <button
                    className="candidate"
                    key={t.id}
                    onClick={() => send({ kind: "pin", id: t.id, day: today })}
                  >
                    <Star size={15} /> {t.title}
                    <Plus size={15} />
                  </button>
                ))}
            </section>
            {!rough && !snoozed && (
              <section className="glass suggestion">
                <small>
                  <Sparkles size={18} />{" "}
                  {quiet(
                    String(hour).padStart(2, "0") + ":00",
                    user.preferences,
                  )
                    ? "QUIET HOURS · "
                    : ""}
                  NEXT BEST ACTION
                </small>
                <h2>{next.title}</h2>
                <p>{next.reason}</p>
                <div className="row">
                  <button
                    className="primary"
                    onClick={() =>
                      next.task
                        ? send(
                            { kind: "complete", id: next.task, done: true },
                            { kind: "complete", id: next.task, done: false },
                          )
                        : go(next.goal ? 1 : 3)
                    }
                  >
                    {next.task ? "Mark done" : "Explore"}{" "}
                    <ArrowRight size={16} />
                  </button>
                  <button onClick={() => snooze(true)}>Snooze</button>
                </div>
              </section>
            )}
          </div>
          <section className="glass rhythm">
            <h2>Daily rhythm</h2>
            {habitGrid()}
          </section>
          {!rough && (
            <div className="columns">
              <section className="glass">
                <h2>On the horizon</h2>
                {goals
                  .filter((g) => g.target_date && g.target_date >= today)
                  .slice(0, 3)
                  .map((g) => (
                    <p className="between" key={g.id}>
                      {g.title}
                      <b>
                        {(Date.parse(g.target_date!) - Date.parse(today)) /
                          86400000}{" "}
                        days
                      </b>
                    </p>
                  ))}
                <button onClick={() => go(1)}>View journey →</button>
              </section>
              <Focus
                save={save}
                owner={user.id}
                task={next.task || null}
                total={total}
              />
            </div>
          )}</Blocks>
        </>
      )}
      {page === 1 && (
        <>
          <div className="between">
            <h1>Journey</h1>
            <button onClick={() => show("Goal")}>+ Goal</button>
          </div>
          {!goals.length && <p>Add your first destination.</p>}
          {goals.map((g) => {
            const list = steps.filter((s) => s.goal_id === g.id),
              done = list.filter((s) => s.done).length;
            return (
              <section key={g.id} className="glass">
                <div className="between">
                  <h2>{g.title}</h2>
                  <button onClick={() => show("Goal", g.id)}>Edit goal</button>
                </div>
                <p>
                  {g.why} · {g.target_date} · {done}/{list.length} milestones
                </p>
                <div
                  className="road"
                  style={{ color: "var(--" + g.category + ")" }}
                >
                  <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
                    <path
                      d="M0 50Q125 -30 250 50T500 50T750 50T1000 50"
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="5"
                      strokeDasharray="9 7"
                    />
                  </svg>
                  {list.map((s) => (
                    <button
                      key={s.id}
                      aria-pressed={!!s.done}
                      className={s.done ? "primary" : ""}
                      onClick={() =>
                        send(
                          { kind: "mark", id: s.id, done: !s.done },
                          { kind: "mark", id: s.id, done: !!s.done },
                        )
                      }
                    >
                      {s.done ? "✓ " : ""}
                      {s.title} {s.target_date}
                    </button>
                  ))}
                </div>
                {tasks.filter((t) => t.goal_id === g.id).map(taskRow)}
                <div className="row">
                  <button onClick={() => show("Milestone", "", g.id)}>
                    + Milestone
                  </button>
                  <button onClick={() => show("Task", "", g.id)}>
                    + Linked task
                  </button>
                </div>
              </section>
            );
          })}
        </>
      )}
      {page === 2 && (
        <section className="glass">
          <div className="between">
            <h1>Tasks</h1>
            <button className="primary" onClick={() => show("Task")}>
              + Task
            </button>
          </div>
          <div className="row">
            {["Inbox", "Today", "Upcoming", "By goal", "Done"].map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => view(f)}
              >
                {f}
              </button>
            ))}
          </div>
          {filter === "By goal"
            ? goals.map((g) => (
                <details key={g.id}>
                  <summary>{g.title}</summary>
                  {active.filter((t) => t.goal_id === g.id).map(taskRow)}
                  <button onClick={() => show("Task", "", g.id)}>+ Task</button>
                </details>
              ))
            : (() => {
                const list =
                  filter === "Done"
                    ? tasks.filter((t) => t.status === "done")
                    : active.filter(
                        (t) =>
                          filter === "Inbox" ||
                          (filter === "Today"
                            ? t.top === today || (t.due && t.due <= today)
                            : t.due && t.due > today),
                      );
                return list.length ? (
                  list.map(taskRow)
                ) : (
                  <p>Nothing here yet. Capture a next step.</p>
                );
              })()}
        </section>
      )}
      {page === 3 && (
        <>
          <section className="glass">
            <h1>Habits</h1>
            {habitGrid(true)}
          </section>
          <section className="glass">
            <h2>{year} in pixels</h2>
            <p>Mood · lighter pixels reflect brighter days.</p>
            <div className="pixels">
              {Array.from(
                {
                  length:
                    (Date.parse(year + "-12-31") - Date.parse(first)) /
                      86400000 +
                    1,
                },
                (_, i) => {
                  const d = shift(first, i),
                    m = days.find((x) => x.day_key === d)?.mood;
                  return (
                    <i
                      key={d}
                      title={d + " · " + (m || "No entry")}
                      style={{
                        background: "var(--accent)",
                        opacity: m ? m / 5 : 0.1,
                      }}
                    />
                  );
                },
              )}
            </div>
          </section>
        </>
      )}
      {modules && (
        <Workspace
          data={modules}
          prefs={user.preferences}
          page={page - 5}
          today={today}
          core={data}
        />
      )}
      {page === 4 && (
        <>
          <h1>Settings</h1><Link className="badge" href="/settings/agent">Agent settings ↗</Link> <Link className="badge" href="/settings/landing">Edit public page ↗</Link>
          <ThemeStudio
            saved={user.theme}
            hour={hour}
            library={library}
            earned={steps.some((s) => s.done)}
          />
          <Customize p={user.preferences}/><Account user={user} />
        </>
      )}
      <dialog ref={dialog} className="glass">
        <div className="between">
          <h2>
            {edit ? "Edit " : ""}
            {editor}
          </h2>
          <button aria-label="Dismiss" onClick={() => dialog.current?.close()}>
            ×
          </button>
        </div>
        {editor === "Shortcuts" ? (
          <>
            <p>Q capture · G then T/J/A/H/S · ? shortcuts</p>
            {nav.map((n, i) => (
              <button
                key={n}
                onClick={() => {
                  go(i);
                  dialog.current?.close();
                }}
              >
                {n}
              </button>
            ))}
          </>
        ) : (
          <form
            key={editor + edit + goal}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(
                e.currentTarget,
                (e.nativeEvent as SubmitEvent).submitter,
              );
              start(() => submit(f));
            }}
          >
            {editor !== "Close the day" && (
              <label>
                Title
                <input
                  name="title"
                  required
                  maxLength={240}
                  defaultValue={current?.title || target?.title || habit?.title}
                  placeholder={
                    editor === "Task"
                      ? "Read tomorrow 15m !1"
                      : "Name your next step"
                  }
                />
              </label>
            )}
            {editor === "Task" && (
              <>
                <label>
                  Goal
                  <Select name="goal" defaultValue={current?.goal_id || goal}>
                    <option value="">None</option>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </Select>
                </label>
                <div className="row">
                  <label>
                    Priority
                    <Select
                      name="priority"
                      defaultValue={current?.priority || ""}
                    >
                      <option value="">Auto</option>
                      <option>1</option>
                      <option>2</option>
                      <option>3</option>
                    </Select>
                  </label>
                  <label>
                    Minutes
                    <input
                      name="minutes"
                      type="number"
                      min={1}
                      max={1440}
                      defaultValue={current?.estimate_min || ""}
                    />
                  </label>
                </div>
              </>
            )}
            {editor === "Goal" && (
              <>
                <label>
                  Why
                  <input name="why" defaultValue={target?.why || ""} />
                </label>
                <label>
                  Area
                  <Select name="category" defaultValue={target?.category}>
                    {[
                      "career",
                      "education",
                      "exam",
                      "business",
                      "money",
                      "health",
                      "relocation",
                    ].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                </label>
              </>
            )}
            {editor === "Habit" && (
              <label>
                Minimum version
                <input name="min" defaultValue={habit?.minimum_version_text} />
              </label>
            )}
            {["Habit", "Task"].includes(editor) && (
              <label>
                When… then…
                <input
                  name="cue"
                  defaultValue={habit?.cue_text || current?.cue_text || ""}
                />
              </label>
            )}
            {["Task", "Goal", "Milestone"].includes(editor) && (
              <label>
                Target date
                <DatePicker
                  name="date"
                  defaultValue={current?.due || target?.target_date || ""}
                />
              </label>
            )}
            {editor === "Close the day" && (
              <>
                <p>
                  {wins} priorities · {todayLogs.length} check-ins · {total}{" "}
                  minutes focused
                </p>
                {["mood", "energy"].map((k) => (
                  <label key={k}>
                    {k}
                    <Select
                      name={k}
                      defaultValue={
                        (k === "mood" ? day?.mood : day?.energy) || 3
                      }
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </Select>
                  </label>
                ))}
                <label>
                  One thing to remember
                  <textarea name="note" defaultValue={day?.note || ""} />
                </label>
                <button name="close" value="yes" className="primary">
                  Finish today
                </button>
              </>
            )}
            <button disabled={pending}>Save</button>
          </form>
        )}
      </dialog>
      {toast && (
        <div className="toast glass" role="status">
          {toast.msg}{" "}
          {toast.undo && (
            <button onClick={() => send(toast.undo!)}>Undo</button>
          )}
        </div>
      )}
    </DndContext>
  );
}
