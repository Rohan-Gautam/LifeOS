"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Brain,Briefcase,
  BookOpen,
  Wallet,
  Coffee,
  CalendarDays,
  Orbit,
  Sun,
  Route,
  ListChecks,
  Sprout,
  Settings,
  Plus,
} from "lucide-react";
import { Clock } from "./Overview";
import { tabs } from "@/lib/modules";
export const paths = [
  "/today",
  "/journey",
  "/tasks",
  "/habits",
  "/settings/theme",
  "/jobs",
  "/study",
  "/finance",
  "/rdr",
  "/review","/memory",
];
const nav = ["Today", "Journey", "Tasks", "Habits", "Settings", ...tabs,"Memory"],
  icons = [
    Sun,
    Route,
    ListChecks,
    Sprout,
    Settings,
    Briefcase,
    BookOpen,
    Wallet,
    Coffee,
    CalendarDays,Brain,
  ];
export default function Shell({ zone }: { zone: string }) {
  const router = useRouter(),
    path = usePathname(),
    page = paths.indexOf(path);
  useEffect(() => {
    for (const href of paths) router.prefetch(href);
  }, [router]);
  function go(i: number) {
    if (i === page) return;
    if (
      document.querySelector(".studio[data-dirty=true]") &&
      !confirm("Discard pending changes?")
    )
      return;
    router.push(paths[i]);
  }
  return (
    <header>
      <h2>
        <span className="portrait"><Orbit color="var(--accent)" size={30} /></span> LifeOS
      </h2>
      <nav>
        {[0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 4].map((i) => {
          const label = nav[i],
            Icon = icons[i];
          return (
            <button
              key={label}
              aria-current={page === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              <Icon size={18} /> {label}<span aria-hidden id={"badge"+i}/>
            </button>
          );
        })}
      </nav>
      <div id="capsule"/><Clock zone={zone} />
      <button
        hidden={page===10||page<0}
        className="primary"
        onClick={() => window.dispatchEvent(new Event("capture"))}
      >
        <Plus size={18} /> Capture
      </button>
    </header>
  );
}
