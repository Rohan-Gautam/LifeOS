import { useEffect, useState } from "react";
import { Flower2 } from "lucide-react";
import type { Action } from "@/app/actions";
type Timer = Extract<Action, { kind: "focus" }> & { end: number };
export function Focus({
  save,
  task,
  total,
  owner,embedded=false,
}: {
  save: (a: Action) => Promise<boolean>;
  task: string | null;
  total: number;
  owner: string;embedded?:boolean;
}) {
  const key = "focus:" + owner;
  const [timer, set] = useState<Timer | null>(null),
    [now, tick] = useState(0);
  useEffect(() => {
    function refresh() {
      tick(Date.now());
      set(JSON.parse(localStorage.getItem(key) || "null"));
    }
    refresh();
    const i = setInterval(refresh, 1000);
    return () => clearInterval(i);
  }, [key]);
  function update(value: Timer | null) {
    localStorage.setItem(key, JSON.stringify(value));
    set(value);
  }
  const s = timer ? Math.max(0, Math.ceil((timer.end - now) / 1000)) : 0;
  return (
    <section className="glass" id={embedded?undefined:"focus"}>
      <h2>
        <Flower2 /> Focus garden
      </h2>
      <p>{total} min today</p>
      <div className="row">
        {Array.from({ length: Math.floor(total / 25) }, (_, i) => (
          <Flower2 key={i} color="var(--second)" />
        ))}
      </div>
      <div className="row">
        {timer ? (
          <>
            <h2 className="led">
              {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
            </h2>
            {s === 0 && (
              <button
                className="primary"
                onClick={async () => {
                  if (await save(timer)) update(null);
                }}
              >
                Plant flower
              </button>
            )}
            <button onClick={() => update(null)}>Cancel</button>
          </>
        ) : (
          [25, 50].map((minutes) => (
            <button
              key={minutes}
              onClick={() =>
                update({
                  kind: "focus",
                  minutes: minutes as 25 | 50,
                  end: Date.now() + minutes * 60000,
                  task,
                  id: crypto.randomUUID(),
                })
              }
            >
              Start {minutes} min
            </button>
          ))
        )}
      </div>
    </section>
  );
}
