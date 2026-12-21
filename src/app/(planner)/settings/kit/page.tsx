"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import {
  Button,
  IconButton,
  Select,
  MultiSelect,
  Textarea,
  Input,
  DatePicker,
  TimePicker,
  Slider,
  Switch,
  Checkbox,
  NumberStepper,
  RotaryKnob,
  SegmentedControl,
  ColorField,
  Dialog,
  Accordion,
  Tabs,
  Tooltip,
  DropdownMenu,
  Popover,
  Badge,
  Skeleton,
  ProgressTube,
  EmptyState,
} from "@/components/ui/Kit";
import { Dial } from "@/components/Overview";
export default function Kit() {
  const [value, set] = useState(50),
    [range, rangeSet] = useState([15, 78]),
    [tone, tint] = useState("#a78bfa"),
    [message, show] = useState("");
  const choices = ["Forest", "Ocean", "Sky"].map((v) => (
    <option key={v}>{v}</option>
  ));
  return (
    <div className="kit">
      <h1>Control library</h1>
      <section className="glass">
        <h2>Actions</h2>
        <div className="row">
          {(["primary", "secondary", "ghost", "danger", "icon"] as const).map(
            (variant) => (
              <Button
                key={variant}
                variant={variant}
                onClick={() => show(variant)}
              >
                {variant}
              </Button>
            ),
          )}
          <IconButton label="Add" onClick={() => show("Added")}>
            <Plus />
          </IconButton>
          <Button disabled>Disabled</Button>
          <Button busy>Save</Button>
          <Button aria-pressed>Pressed</Button>
        </div>
      </section>
      <section className="glass">
        <h2>Fields</h2>
        <div className="tiles">
          <label>
            Project
            <Input placeholder="Name" />
          </label>
          <label>
            Notes
            <Textarea />
          </label>
          <label>
            Required
            <Input aria-invalid aria-describedby="hint" />
            <small id="hint">Choose a name</small>
          </label>
          <label>
            Landscape<Select>{choices}</Select>
          </label>
          <label>
            Collections<MultiSelect>{choices}</MultiSelect>
          </label>
          <label>
            When
            <DatePicker name="date" />
          </label>
          <label>
            At
            <TimePicker name="time" />
          </label>
          <NumberStepper label="Count" />
          <ColorField value={tone} change={tint} />
        </div>
        <div className="row">
          <Switch aria-label="Enable" /> <Checkbox aria-label="Completed" />
          <SegmentedControl values={["Day", "Week", "Month"]} />
        </div>
        <Slider
          label="Volume"
          value={[value]}
          max={100}
          step={1}
          change={(v) => set(v[0])}
        />
        <Slider
          label="Interval"
          max={100}
          step={1}
          value={range}
          change={rangeSet}
        />
        <RotaryKnob label="Dial" value={value} onChange={set} />
      </section>
      <section className="glass">
        <h2>Navigation</h2>
        <Tabs.Root defaultValue="Today">
          <Tabs.List>
            {["Today", "Week"].map((t) => (
              <Tabs.Trigger key={t} value={t}>
                {t}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {["Today", "Week"].map((t) => (
            <Tabs.Content key={t} value={t}>
              {t} overview
            </Tabs.Content>
          ))}
        </Tabs.Root>
        <Accordion.Root type="single" collapsible>
          <Accordion.Item value="details">
            <Accordion.Header>
              <Accordion.Trigger>Details</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>Keyboard and touch controls</Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
        <div className="row">
          {["Dialog", "Sheet", "Commands"].map((t) => (
            <Dialog.Root key={t}>
              <Dialog.Trigger>{t}</Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="veil" />
                <Dialog.Content
                  className={"kit-modal " + (t === "Sheet" ? "sheet" : "")}
                >
                  <Dialog.Title>{t}</Dialog.Title>
                  <Dialog.Description>Press Escape to close</Dialog.Description>
                  {t === "Commands" && <Select>{choices}</Select>}
                  <Dialog.Close>Close</Dialog.Close>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          ))}
          <Popover.Root>
            <Popover.Trigger>Popover</Popover.Trigger>
            <Popover.Content className="popup">Quick actions</Popover.Content>
          </Popover.Root>
          <Tooltip.Provider>
            <Tooltip.Root>
              <Tooltip.Trigger>Hint</Tooltip.Trigger>
              <Tooltip.Content className="popup">
                Keyboard accessible
              </Tooltip.Content>
            </Tooltip.Root>
          </Tooltip.Provider>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>Menu</DropdownMenu.Trigger>
            <DropdownMenu.Content className="popup">
              <DropdownMenu.Item onSelect={() => show("Archived")}>
                Archive
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>
      </section>
      <section className="glass">
        <h2>Feedback</h2>
        <div className="row">
          <Badge>Active</Badge>
          <ProgressTube value={value} />
          <Dial value={value} />
        </div>
        <Skeleton />
        <EmptyState>Start with a single task.</EmptyState>
      </section>
      {message && (
        <div className="toast glass" role="status">
          {message} <Button onClick={() => show("")}>Undo</Button>
        </div>
      )}
    </div>
  );
}
