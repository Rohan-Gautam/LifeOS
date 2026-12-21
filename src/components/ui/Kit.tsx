"use client";
import {
  Children,
  isValidElement,
  useState,
  useId,
  useRef,
  type ReactNode,
  type ComponentProps,
} from "react";
import {
  Popover,
  Switch as Toggle,
  Checkbox as Box,
  Slider as Track,
  RadioGroup,
  Dialog as Modal,
  Tooltip as Tip,
  DropdownMenu as Menu,
  Tabs as Tab,
  Accordion as Fold,
} from "radix-ui";
import { DayPicker } from "react-day-picker";
import {
  Check,
  ChevronDown,
  Minus,
  Plus,
  CalendarDays,
  Pipette,
} from "lucide-react";
export function Button({
  variant = "secondary",
  size = "normal",
  busy,
  children,
  ...props
}: ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "icon";
  size?: "small" | "normal" | "large";
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      className={[variant, size, props.className].join(" ")}
      disabled={props.disabled || busy}
      aria-busy={busy}
    >
      {busy ? "Working…" : children}
    </button>
  );
}
export function IconButton({
  label,
  ...props
}: ComponentProps<typeof Button> & { label: string }) {
  return <Button variant="icon" aria-label={label} {...props} />;
}
export function Switch(props: ComponentProps<typeof Toggle.Root>) {
  return (
    <Toggle.Root className="switch" {...props}>
      <Toggle.Thumb />
    </Toggle.Root>
  );
}
export function Checkbox(props: ComponentProps<typeof Box.Root>) {
  return (
    <Box.Root className="box" {...props}>
      <Box.Indicator>
        <Check size={18} />
      </Box.Indicator>
    </Box.Root>
  );
}
export function Select({
  name,
  value,
  defaultValue,
  children,
  onChange,
  multiple = false,
  disabled,
}: {
  name?: string;
  value?: string;
  defaultValue?: string | number;
  children: ReactNode;
  onChange?: (e: { target: { value: string } }) => void;
  multiple?: boolean;
  disabled?: boolean;
}) {
  const options = Children.toArray(children).flatMap((o) =>
    isValidElement<{ value?: string; children: ReactNode }>(o)
      ? [
          {
            value: String(o.props.value ?? o.props.children),
            label: o.props.children,
          },
        ]
      : [],
  );
  const [selected, set] = useState<string[]>(
      multiple ? [] : [String(defaultValue ?? options[0]?.value ?? "")],
    ),
    [open, show] = useState(false),
    [query, search] = useState(""),
    id = useId();
  const active = value === undefined ? selected : [value],
    filtered = options.filter((o) =>
      String(o.label).toLowerCase().includes(query.toLowerCase()),
    );
  const list = useRef<HTMLDivElement>(null);
  function choose(v: string) {
    set(
      multiple
        ? active.includes(v)
          ? active.filter((x) => x !== v)
          : [...active, v]
        : [v],
    );
    onChange?.({ target: { value: v } });
    if (!multiple) show(false);
  }
  return (
    <span className="field">
      {active.map((v) => (
        <input
          key={v}
          type="hidden"
          name={name}
          value={v}
          disabled={disabled}
        />
      ))}
      <Popover.Root
        open={open}
        onOpenChange={(v) => {
          show(v);
          search("");
        }}
      >
        <Popover.Trigger className="picker" type="button" disabled={disabled}>
          {options
            .filter((o) => active.includes(o.value))
            .map((o) => o.label)
            .join(", ") || "Choose"}{" "}
          <ChevronDown size={16} />
        </Popover.Trigger>
        <Popover.Content
          sideOffset={5}
          collisionPadding={12}
          className="popup"
          aria-label="Select an option"
          onKeyDown={(e) => {
            const buttons = Array.from(
              list.current?.querySelectorAll("button") || [],
            );
            const i = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              buttons[
                (i + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) %
                  buttons.length
              ]?.focus();
            }
            if (e.key === "Enter" && i === -1) {
              e.preventDefault();
              buttons[0]?.click();
            }
          }}
        >
          <input
            aria-label="Search options"
            placeholder="Search…"
            role="combobox"
            aria-controls={id}
            aria-expanded
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div
            id={id}
            ref={list}
            role="listbox"
            aria-label="Choices"
            aria-multiselectable={multiple}
          >
            {filtered.map((o) => (
              <button
                type="button"
                role="option"
                aria-selected={active.includes(o.value)}
                key={o.value}
                onClick={() => choose(o.value)}
              >
                {o.label} {active.includes(o.value) && <Check size={16} />}
              </button>
            ))}
            {!filtered.length && <p>No matches</p>}
          </div>
        </Popover.Content>
      </Popover.Root>
    </span>
  );
}
export const Combobox = Select;
export function MultiSelect(props: ComponentProps<typeof Select>) {
  return <Select {...props} multiple />;
}
export function DatePicker({
  name,
  defaultValue,
  required,
}: {
  name?: string;
  defaultValue?: string;
  required?: boolean;
}) {
  const [day, set] = useState(defaultValue || ""),
    [open, show] = useState(false);
  const selected = day ? new Date(day + "T12:00:00") : undefined;
  return (
    <span className="field">
      <input type="hidden" name={name} value={day} />
      <Popover.Root open={open} onOpenChange={show}>
        <Popover.Trigger type="button" className="picker">
          <CalendarDays size={18} />
          {day || "Choose date"}
        </Popover.Trigger>
        <Popover.Content
          className="popup calendar"
          collisionPadding={10}
          aria-label="Choose date"
        >
          <DayPicker
            mode="single"
            autoFocus
            defaultMonth={selected}
            selected={selected}
            onSelect={(d) => {
              if (d || !required) set(d ? d.toLocaleDateString("sv-SE") : "");
              show(false);
            }}
          />
          {!required && (
            <Button
              onClick={() => {
                set("");
                show(false);
              }}
            >
              Clear
            </Button>
          )}
        </Popover.Content>
      </Popover.Root>
    </span>
  );
}
export function TimePicker({
  name,
  defaultValue = "00:00",
}: {
  name: string;
  defaultValue?: string;
}) {
  const [v, set] = useState(defaultValue.split(":"));
  return (
    <span className="timefield">
      <input type="hidden" name={name} value={v.join(":")} />
      {[24, 60].map((n, i) => (
        <Select
          key={n}
          value={v[i]}
          onChange={(e) => set(v.map((x, j) => (i === j ? e.target.value : x)))}
        >
          {Array.from({ length: n }, (_, k) => (
            <option key={k}>{String(k).padStart(2, "0")}</option>
          ))}
        </Select>
      ))}
    </span>
  );
}
export function Slider({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  change,
}: {
  label: string;
  value: number[];
  min?: number;
  max?: number;
  step?: number;
  change: (v: number[]) => void;
}) {
  return (
    <Track.Root
      className="track"
      min={min}
      max={max}
      step={step}
      value={value}
      onValueChange={change}
    >
      <Track.Track>
        <Track.Range />
      </Track.Track>
      {value.map((n, i) => (
        <Track.Thumb
          key={i}
          aria-label={label + (value.length > 1 ? " " + (i + 1) : "")}
        >
          <output>{Number(n.toFixed(3))}</output>
        </Track.Thumb>
      ))}
    </Track.Root>
  );
}
export function ColorField({
  value,
  change,
}: {
  value: string;
  change: (s: string) => void;
}) {
  return (
    <span className="field">
      <input
        style={{ borderLeft: "2rem solid " + value }}
        defaultValue={value}
        key={value}
        maxLength={7}
        onChange={(e) => {
          if (/^#[\da-f]{6}$/i.test(e.target.value)) change(e.target.value);
        }}
        onBlur={(e) => {
          e.target.value = value;
        }}
      />
      <IconButton
        label="Sample colour"
        onClick={async () => {
          const picker = (
            window as unknown as {
              EyeDropper?: new () => {
                open: () => Promise<{ sRGBHex: string }>;
              };
            }
          ).EyeDropper;
          if (picker)
            try {
              change((await new picker().open()).sRGBHex);
            } catch {}
          else window.alert("Eyedropper unavailable. Enter a hex colour.");
        }}
      >
        <Pipette size={17} />
      </IconButton>
    </span>
  );
}
export function NumberStepper({ label }: { label: string }) {
  const [n, set] = useState(1);
  return (
    <span className="timefield">
      <IconButton label="Decrease" onClick={() => set(n - 1)}>
        <Minus />
      </IconButton>
      <input
        type="number"
        aria-label={label}
        value={n}
        onChange={(e) => set(Number(e.target.value))}
      />
      <IconButton label="Increase" onClick={() => set(n + 1)}>
        <Plus />
      </IconButton>
    </span>
  );
}
export function RotaryKnob({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <span
      className="knob"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          onChange(Math.min(100, Math.max(0, value - e.movementY)));
      }}
      onKeyDown={(e) => {
        if (e.key.startsWith("Arrow")) {
          e.preventDefault();
          onChange(
            Math.min(
              100,
              Math.max(
                0,
                value + (["ArrowUp", "ArrowRight"].includes(e.key) ? 1 : -1),
              ),
            ),
          );
        }
      }}
    >
      <i style={{ transform: "rotate(" + (value * 2.7 - 135) + "deg)" }} />
    </span>
  );
}
export function SegmentedControl({ values }: { values: string[] }) {
  return (
    <RadioGroup.Root className="row" defaultValue={values[0]}>
      {values.map((v) => (
        <RadioGroup.Item key={v} value={v}>
          {v}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
export const Radio = SegmentedControl,
  Dialog = Modal,
  Drawer = Modal,
  Tooltip = Tip,
  DropdownMenu = Menu,
  Tabs = Tab,
  Accordion = Fold;
export { Popover };
export function Input(props: ComponentProps<"input">) {
  return <input {...props} />;
}
export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} />;
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
export function ProgressTube({ value }: { value: number }) {
  return <progress value={value} max={100} />;
}
export function Skeleton() {
  return <div className="tile animate-pulse h-16" aria-busy />;
}
export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="tile">{children}</p>;
}
