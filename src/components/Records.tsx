import { Select, DatePicker } from "./ui/Kit";
import { useRef, useState, startTransition } from "react";
import {
  areas,
  kinds,
  pipeline,
  stages,
  statuses,
  paise,
  type Table,
} from "@/lib/modules";
import { putRecord } from "@/app/modules";
const forms = {
  job_applications: [
    "company",
    "role",
    "url",
    "stage",
    "applied_on",
    "follow_up_on",
    "location",
    "salary_range",
    "notes",
  ],
  study_topics: ["area", "title", "confidence", "status"],
  study_sessions: ["day_key", "minutes", "note"],
  leetcode_counters: ["day_key", "easy", "medium", "hard"],
  transactions: ["kind", "category", "amount_paise", "day_key", "note"],
  money_goals: ["name", "target_paise", "saved_paise", "deadline"],
  rdr_items: [
    "name",
    "stage",
    "next_action",
    "next_action_on",
    "value_paise",
    "notes",
  ],
  reviews: ["forward", "drain", "change", "priorities"],
};
export const prompts = [
  "What moved me forward?",
  "What drained me?",
  "One change for next week",
  "Next week’s top three",
];
const captions: Record<string, string> = {
  url: "Listing URL",
  salary_range: "Pay / CTC",
  day_key: "Day",
  confidence: "Confidence · 1–5",
  notes: "Notes",
  ...Object.fromEntries(forms.reviews.map((s, i) => [s, prompts[i]])),
};
export function RecordEditor({
  table,
  today,
  item,
  preview,
  label,
  summary,
}: {
  table: Table;
  today: string;
  item?: { id: string };
  preview: (action: {
    table: Table;
    value: Record<string, unknown>;
    id: string;
    now: string;
  }) => void;
  label: string;
  summary?: string[];
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [error, fail] = useState(""),
    [pending, wait] = useState(false);
  const values = (item || {}) as Record<string, unknown>,
    fields = forms[table],
    isReview = table === "reviews";
  const options: Record<string, readonly string[]> = {
    stage: table === "job_applications" ? stages : pipeline,
    area: areas,
    status: statuses,
    kind: kinds,
  };
  function type(k: string) {
    if (k.endsWith("_on") || k === "day_key" || k === "deadline") return "date";
    if (
      k.endsWith("_paise") ||
      ["confidence", "minutes", "easy", "medium", "hard"].includes(k)
    )
      return "number";
    return k === "url" ? "url" : "text";
  }
  async function submit(f: FormData) {
    const data: Record<string, unknown> = {};
    for (const k of fields) {
      const v = String(f.get(k) || "").trim();
      data[k] = k.endsWith("_paise")
        ? paise(v)
        : type(k) === "number"
          ? Number(v)
          : type(k) === "date"
            ? v || null
            : v;
    }
    if (
      table === "job_applications" &&
      data.stage !== "Saved" &&
      !data.applied_on
    )
      data.applied_on = today;
    wait(true);
    try {
      const value = isReview
        ? { week_key: today, answers: fields.map((k) => data[k]), summary }
        : data;
      preview({
        table,
        value,
        id: item?.id || crypto.randomUUID(),
        now: new Date().toISOString(),
      });
      const ok = await putRecord(table, value, item?.id);
      if (ok) {
        dialog.current?.close();
      } else fail("Check required fields, dates and amounts.");
    } catch {
      fail("Unable to save. Retry shortly.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className={item ? "" : "primary"}
        onClick={() => {
          fail("");
          dialog.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog className="glass" ref={dialog}>
        <div className="between">
          <h2>{label}</h2>
          <button aria-label="Dismiss" onClick={() => dialog.current?.close()}>
            ×
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            startTransition(() => submit(f));
          }}
        >
          {fields.map((k, i) => {
            const title =
              captions[k] ||
              k
                .replace("_paise", " (₹)")
                .replaceAll("_", " ")
                .replace(/^./, (x) => x.toUpperCase());
            const value = String(
              isReview
                ? (values.answers as string[] | undefined)?.[i] || ""
                : k.endsWith("_paise")
                  ? Number(values[k] || 0) / 100
                  : (values[k] ??
                    (k === "day_key"
                      ? today
                      : k === "confidence"
                        ? 1
                        : type(k) === "number"
                          ? 0
                          : "")),
            );
            return (
              <label key={k}>
                {title}
                {options[k] ? (
                  <Select name={k} defaultValue={value || options[k][0]}>
                    {options[k].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </Select>
                ) : type(k) === "date" ? (
                  <DatePicker
                    name={k}
                    defaultValue={value}
                    required={k === "day_key"}
                  />
                ) : isReview || k === "notes" ? (
                  <textarea name={k} defaultValue={value} maxLength={1800} />
                ) : (
                  <input
                    name={k}
                    defaultValue={value}
                    type={type(k)}
                    min={
                      type(k) === "number"
                        ? ["minutes", "confidence"].includes(k)
                          ? 1
                          : 0
                        : undefined
                    }
                    step={k.endsWith("_paise") ? ".01" : undefined}
                    max={k === "confidence" ? 5 : undefined}
                    required={[
                      "company",
                      "role",
                      "title",
                      "category",
                      "name",
                      "day_key",
                      "minutes",
                      "confidence",
                    ].includes(k)}
                  />
                )}
              </label>
            );
          })}
          <p role="alert">{error}</p>
          <button className="primary" disabled={pending}>
            Save record
          </button>
        </form>
      </dialog>
    </>
  );
}
