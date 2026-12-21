import { useEffect, useState } from "react";
import {
  Timer,
  Flame,
  CheckCheck,
  Leaf,
  Flag,
  ArrowUpRight,
} from "lucide-react";
import type { Data } from "@/lib/core";
import { streak } from "@/lib/core";
export function Clock({ zone }: { zone: string }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hour: "numeric",
      minute: "2-digit",
    });
    const update = () => setTime(fmt.format(new Date()));
    update();
    const timer = setInterval(update, 10000);
    return () => clearInterval(timer);
  }, [zone]);
  return <time>{time}</time>;
}
export function Dial({ value }: { value: number }) {
  return (
    <div
      className="dial"
      role="meter"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Day progress"
    >
      <svg viewBox="0 0 220 220">
        <defs>
          <linearGradient id="progress">
            <stop stopColor="var(--third)" />
            <stop offset=".5" stopColor="var(--accent)" />
            <stop offset="1" stopColor="var(--second)" />
          </linearGradient>
        </defs>
        {Array.from({ length: 72 }, (_, i) => (
          <path
            key={i}
            d={i % 6 ? "M110 7v4" : "M110 6v9"}
            stroke="currentColor"
            opacity={i % 6 ? 0.4 : 0.95}
            transform={"rotate(" + i * 5 + " 110 110)"}
          />
        ))}
        {["third", "accent", "second", "warning", "success"].map((c, i) => (
          <circle
            key={c}
            cx="110"
            cy="110"
            r="88"
            fill="none"
            stroke={"var(--" + c + ")"}
            strokeWidth="8"
            pathLength="100"
            strokeDasharray="17.6 82.4"
            transform={"rotate(" + (i * 72 - 86) + " 110 110)"}
            strokeLinecap="round"
            opacity=".62"
          />
        ))}
        <circle
          cx="110"
          cy="110"
          r="75"
          stroke="currentColor"
          opacity=".2"
          strokeWidth="4"
          fill="none"
        />
        <circle
          cx="110"
          cy="110"
          r="75"
          pathLength="100"
          transform="rotate(-90 110 110)"
          stroke="url(#progress)"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={value + " 100"}
        />
      </svg>
      <div>
        <span>DAY</span>
        <strong>
          {value}
          <sup>%</sup>
        </strong>
        <small>Progress</small>
      </div>
    </div>
  );
}
export function Overview({
  data,
  today,
  total,
  go,
}: {
  data: Data;
  today: string;
  total: number;
  go: (page: number) => void;
}) {
  const { tasks, habits, logs, steps } = data;
  const longest = Math.max(
    0,
    ...habits.map(
      (h) =>
        streak(
          logs.filter((l) => l.habit_id === h.id),
          today,
        ).current,
    ),
  );
  const cards = [
    {
      label: "Tasks",
      icon: CheckCheck,
      tone: "third",
      n: tasks.filter((t) => t.status === "done").length,
      d: tasks.length,
      unit: "done",
      page: 2,
    },
    {
      label: "Habits",
      icon: Leaf,
      tone: "success",
      n: logs.filter((l) => l.day_key === today && l.level !== "freeze").length,
      d: habits.length,
      unit: "today",
      page: 3,
    },
    {
      label: "Focus",
      icon: Timer,
      tone: "accent",
      n: total,
      d: 50,
      unit: "min",
      page: -1,
    },
    {
      label: "Best active run",
      icon: Flame,
      tone: "warning",
      n: longest,
      d: Math.max(7, Math.ceil(longest / 7) * 7),
      unit: "days",
      page: 3,
    },
    {
      label: "Milestones",
      icon: Flag,
      tone: "second",
      n: steps.filter((s) => s.done).length,
      d: steps.length,
      unit: "reached",
      page: 1,
    },
  ];
  return (
    <div className="metrics">
      {cards.map(({ label, icon: Icon, tone, n, d, unit, page }) => (
        <button
          key={label}
          className="glass metric"
          style={{ "--tone": "var(--" + tone + ")" } as React.CSSProperties}
          onClick={() =>
            page === -1
              ? document
                  .getElementById("focus")
                  ?.scrollIntoView({ block: "center" })
              : go(page)
          }
        >
          <span>
            <Icon size={17} />
            {label}
            <ArrowUpRight size={14} />
          </span>
          <strong>{n}</strong>{" "}
          <small>
            / {d} {unit}
          </small>
          <div>
            <i
              style={{ width: Math.min(100, (100 * n) / Math.max(d, 1)) + "%" }}
            />
          </div>
        </button>
      ))}
    </div>
  );
}
