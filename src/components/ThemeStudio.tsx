"use client";
import { RotaryKnob, Select, Switch, Slider, ColorField } from "./ui/Kit";
import { useEffect, useState, useTransition } from "react";
import {
  materials, presets,
  applyTheme,
  schema,
  variables,
  type ThemeConfig,
} from "@/lib/theme";
import { palette, lch, color, ink, contrastRatio } from "@/lib/contrast";
import { wallpaper,extractPalette } from "@/lib/wallpaper";
import { saveTheme } from "@/app/theme-actions";
import {libraryImages,uploadImage} from '@/app/assets/actions'
import Gallery from "./Gallery"
import { Scene } from "./Scene";
export type Library = { id: string; config: ThemeConfig }[];
export default function ThemeStudio({
  saved,
  library,
  earned,
  hour,
}: {
  saved: ThemeConfig;
  library: Library;
  earned: boolean;
  hour: number;
}) {
  const [theme, set] = useState(saved),
    [history, record] = useState<ThemeConfig[]>([]),
    [future, redo] = useState<ThemeConfig[]>([]),
    [message, say] = useState(""),
    [raw, json] = useState(""),
    [rules, css] = useState(saved.custom || ""),
    [pending, start] = useTransition(),
    [replay, play] = useState(0);
  const [files,images]=useState<{id:string,kind:string}[]>([])
function applyFile(dataUrl:string,kind:string){
if(kind==='avatar')change({...theme,avatar:dataUrl})
else change({...theme,background:{...theme.background,mode:'image',image:{dataUrl,blur:0,dim:.25,fit:'cover',parallax:false,focalX:50,focalY:50}}})
}
const [retry, attempt] = useState(0);
  const [failed, error] = useState(false);
  const canonical=schema.safeParse(theme); const dirty = !canonical.success || JSON.stringify(canonical.data) !== JSON.stringify(saved);
  const { glass: g, background: b, colors: c, motion: m } = theme;
  const { effective } = variables(theme);
  useEffect(() => {
    if (!dirty) return;
    let active = true;
    const timer = setTimeout(
      async () => {
        try {
          if (!(await saveTheme(theme))) throw Error();
          if (active) {
            error(false);
            say("Saved ✓");
          }
        } catch {
          if (active) error(true);
        }
      },
      failed ? 3000 : 600,
    );
    function guard(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", guard);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("beforeunload", guard);
    };
  }, [dirty, theme, retry, failed]);
  useEffect(() => {
    try {
      localStorage.setItem("lifeos-theme", JSON.stringify(theme));
    } catch {}
    applyTheme(theme);
  }, [theme, saved]);
  useEffect(() => {
    if (!failed) return;
    const t = setInterval(() => attempt((v) => v + 1), 5000);
    return () => clearInterval(t);
  }, [failed]);
  function display(t: ThemeConfig) {
    error(false);
    set(t);
    css(t.custom || "");
    applyTheme(t);
    say("");
  }
  function change(t: ThemeConfig) {
    record([...history.slice(-29), theme]);
    redo([]);
    display(t);
  }
  function patch(path: string, value: unknown) {
    const next = structuredClone(theme);
    const keys = path.split("."),
      last = keys.pop()!;
    const object = keys.reduce(
      (o, k) => o[k] as Record<string, unknown>,
      next as unknown as Record<string, unknown>,
    );
    object[last] = value;
    change(next);
  }
  function value(path: string) {
    return path
      .split(".")
      .reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], theme);
  }
  function label(path: string) {
    const s = path
      .split(".")
      .pop()!
      .replace(/[A-Z]/g, (x) => " " + x.toLowerCase());
    return s[0].toUpperCase() + s.slice(1);
  }
  function toggle(path: string) {
    return (
      <label key={path}>
        <span>{label(path)}</span>
        <Switch
          checked={!!value(path)}
          onCheckedChange={(v) => patch(path, v)}
        />
      </label>
    );
  }
  function choice(path: string, options: string[], name = label(path)) {
    return (
      <label key={path}>
        {name}
        <Select
          value={String(value(path))}
          onChange={(e) => patch(path, e.target.value)}
        >
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
      </label>
    );
  }
  function slider(path: string, max = 1, min = 0, step = 0.01) {
    const v = Number(value(path));
    return (
      <div key={path} className="slider">
        <label>
          {label(path)}
          <Slider
            label={label(path)}
            min={min}
            max={max}
            step={step}
            value={[v]}
            change={([n]) => patch(path, n)}
          />
        </label>
        <input
          aria-label={label(path) + " value"}
          type="number"
          min={min}
          max={max}
          step={step}
          key={v}
          defaultValue={v}
          onBlur={(e) => {
            const n = e.target.valueAsNumber;
            if (e.target.validity.valid && Number.isFinite(n) && n !== v)
              patch(path, n);
            else e.target.value = String(v);
          }}
        />
      </div>
    );
  }
  function swatch(path: string, name = label(path)) {
    const v = String(value(path)),
      [L, C, H] = lch(v);
    return (
      <details key={path}>
        <summary>
          <span className="swatch" style={{ background: v }} />
          {name} · {contrastRatio(v, ink(v)).toFixed(1)}:1
        </summary>
        <label>
          {name}
          <ColorField value={v} change={(v) => patch(path, v)} />
        </label>
        <label>
          Hex
          <input
            key={v}
            defaultValue={v}
            onBlur={(e) => {
              if (/^#[a-f0-9]{6}$/i.test(e.target.value))
                patch(path, e.target.value);
              else e.target.value = v;
            }}
          />
        </label>
        {["Lightness", "Chroma", "Hue"].map((s, i) => (
          <label key={s}>
            {s}
            <Slider
              label={s}
              max={[1, 0.4, 360][i]}
              step={i === 2 ? 1 : 0.001}
              value={[[L, C, H][i]]}
              change={([n]) =>
                patch(
                  path,
                  color(i === 0 ? n : L, i === 1 ? n : C, i === 2 ? n : H),
                )
              }
            />
          </label>
        ))}
      </details>
    );
  }
  function persist(mode: Parameters<typeof saveTheme>[1], id = "") {
    if (mode === "remove" && !confirm("Remove this saved copy?")) return;
    start(async () => {
      try {
        const ok = await saveTheme(theme, mode, id);
        say(
          ok
            ? mode === "apply"
              ? "Theme saved"
              : "Library updated"
            : "Check theme values.",
        );
      } catch {
        say("Could not save. Retry shortly.");
      }
    });
  }
  function read(s: string) {
    try {
      const result = schema.safeParse(JSON.parse(s));
      if (result.success) change(result.data);
      else
        say(
          result.error.issues[0].path.join(".") +
            " · " +
            result.error.issues[0].message,
        );
    } catch {
      say("Invalid JSON");
    }
  }
  const stops = b.stops;
  return (
    <section className="studio" data-dirty={dirty}>
      <div className="glass controls">
        <h2>Theme studio</h2>
        <label>
          Name
          <input
            maxLength={48}
            value={theme.name}
            onChange={(e) => patch("name", e.target.value)}
          />
        </label>
        <div className="row">
          <button
            disabled={!history.length}
            onClick={() => {
              redo([theme, ...future]);
              record(history.slice(0, -1));
              display(history.at(-1)!);
            }}
          >
            Undo
          </button>
          <button
            disabled={!future.length}
            onClick={() => {
              record([...history, theme]);
              redo(future.slice(1));
              display(future[0]);
            }}
          >
            Redo
          </button>
          <button
            onClick={() => {
              const p = presets[Math.floor(Math.random() * presets.length)];
              change({
                ...p,
                colors: {
                  ...p.colors,
                  ...palette(color(0.72, 0.16, Math.random() * 360)),
                },
              });
            }}
          >
            Randomize
          </button>
        </div>
        <details open>
          <summary>Presets & library</summary>
          <Gallery theme={theme} change={change}/>
          <button disabled={pending} onClick={() => persist("copy")}>
            Save as new theme
          </button>
          {library.map((item) => (
            <div className="row" key={item.id}>
              <button onClick={() => change(item.config)}>
                {item.config.name}
              </button>
              <button onClick={() => persist("replace", item.id)}>
                Replace with draft
              </button>
              <button onClick={() => persist("remove", item.id)}>Delete</button>
            </div>
          ))}
        </details>
        {choice("mode", ["dark", "light", "auto"])}
        <details>
          <summary>Colours</summary>
          <button
            onClick={() => patch("colors", { ...c, ...palette(c.accent) })}
          >
            Generate palette from accent
          </button>
          {Object.keys(c)
            .filter((k) => k !== "areaColors")
            .map((k) => swatch("colors." + k))}
          <h3>Life areas</h3>
          {Object.keys(c.areaColors).map((k) =>
            swatch("colors.areaColors." + k),
          )}
        </details>
        <details>
          <summary>Background</summary>
<details><summary>Wallpaper library</summary><button onClick={async()=>{try{images(await libraryImages())}catch{say("Unable to load library")}}}>Load my uploads</button>
<label>Upload avatar<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const file=e.target.files?.[0];if(file)try{applyFile(await uploadImage(await wallpaper(file),'avatar'),'avatar')}catch{say("Avatar upload failed")}}}/></label>
<div className="gallery">{files.map((f,i)=><button key={f.id} style={{background:'url(/assets/'+f.id+') center/cover'}} aria-label={f.kind+' '+i} onClick={()=>applyFile('/assets/'+f.id,f.kind)}/>)}
{Array.from({length:25},(_,i)=><button key={i} style={{background:'url(/art/silk'+i+'.webp) center/cover'}} aria-label={'Silk '+(i+1)} onClick={()=>applyFile('/art/silk'+i+'.webp','wallpaper')}/>)}</div></details>
          {choice(
            "background.mode",
            ["mesh", "aurora", "solid", "linear", "scene", "image"],
            "Background style",
          )}
          {stops.map((_, i) =>
            swatch("background.stops." + i, "Stop " + (i + 1)),
          )}
          <div className="row">
            {stops.length < 4 && (
              <button
                onClick={() => patch("background.stops", [...stops, c.accent])}
              >
                Add stop
              </button>
            )}
            {stops.length > 1 && (
              <button
                onClick={() => patch("background.stops", stops.slice(0, -1))}
              >
                Remove stop
              </button>
            )}
          </div>
          {slider("background.angle", 360, 0, 1)}
          {toggle("background.animate")}
          {slider("background.animSpeed", 2)}
          {slider("background.grain")}
          {slider("background.vignette")}
          {choice("background.scene.variant", [
            "dusk",
            "dawn",
            "forest",
            "ocean",
            "city",
            "minimal",
          ])}
          {["followTimeOfDay", "showStars", "showClouds"].map((k) =>
            toggle("background.scene." + k),
          )}
          <label>
            Wallpaper
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const dataUrl = await uploadImage(await wallpaper(f),'wallpaper');
                  change({
                    ...theme,
                    background: {
                      ...b,
                      mode: "image",
                      image: {
                        dataUrl,focalX:50,focalY:50,
                        blur: 0,
                        dim: 0.25,
                        fit: "cover",
                        parallax: false,
                      },
                    },
                  });
                } catch {
                  say("Choose a PNG, JPEG or WebP under 15 MB.");
                }
              }}
            />
          </label>
          {b.image&&<button onClick={async()=>{const [accent,accent2,accent3]=await extractPalette(b.image!.dataUrl);change({...theme,colors:{...c,...palette(accent),accent2,accent3},glass:{...g,contrastGuard:"strict"}})}}>Create theme from image</button>}
{b.image && (
            <>
              {slider("background.image.focalX",100,0,1)}{slider("background.image.focalY",100,0,1)}
{slider("background.image.blur", 40, 0, 1)}
              {slider("background.image.dim", 0.9)}
              {choice("background.image.fit", ["cover", "contain"])}
              {toggle("background.image.parallax")}
              <button
                onClick={() =>
                  patch("background", { ...b, image: undefined, mode: "mesh" })
                }
              >
                Remove image
              </button>
            </>
          )}
        </details>
        <details>
          <summary>Glass</summary>
{choice("material",[...materials])}
{choice("lighting",["Fixed","Clock","Pointer"])}
{choice("quality",["Auto","Lite","Full"])}
<label>Light angle {theme.lightAngle}°<RotaryKnob label="Light angle" value={Math.round(theme.lightAngle/3.6)} onChange={v=>patch("lightAngle",Math.round(v*3.6))}/></label>
          {toggle("glass.enabled")}
          {choice("glass.contrastGuard", ["strict", "balanced", "off"])}
          {slider("glass.opacity", 0.95, 0.05)}
          {slider("glass.blur", 40, 0, 1)}
          {slider("glass.saturate", 220, 100, 1)}
          {["tint", "borderColor", "glowColor"].map((k) =>
            swatch("glass." + k),
          )}
          {["borderOpacity", "highlight", "shadow", "glow"].map((k) =>
            slider("glass." + k),
          )}
          {slider("glass.noise", 0.2)}
          {slider("glass.radius", 36, 8, 1)}
          {slider("glass.level2Boost", 0.3)}
        </details>
        <details>
          <summary>Animation</summary>
          {choice("motion.level", ["off", "subtle", "full"])}
          {slider("motion.speed", 1.5, 0.5)}
          {["ambient", "celebrations", "parallax", "particles"].map((k) =>
            toggle("motion." + k),
          )}
          <button onClick={() => play(replay + 1)}>Replay celebration</button>
          <p>
            {earned
              ? "✦ Aurora sparkles unlocked"
              : "Complete a milestone to unlock extra sparkles."}
          </p>
        </details>
        <details>
          <summary>Typography & density</summary>
          {choice("typography.pairing", [
            "outfit-geist",
            "sora-inter",
            "jakarta-inter",
            "fraunces-inter",
          ])}
          {slider("typography.scale", 1.2, 0.9)}
          {choice("density", ["compact", "comfortable", "spacious"])}
        </details>
        <details>
          <summary>Accessibility</summary>
          {Object.keys(theme.accessibility).map((k) =>
            toggle("accessibility." + k),
          )}
          <button onClick={() => patch("motion.level", "off")}>
            Disable motion
          </button>
        </details>
        <details>
          <summary>Advanced</summary>
          <label>
            Scoped declarations
            <textarea
              value={rules}
              placeholder="--radius: 16px; letter-spacing: 0.02em"
              onChange={(e) => css(e.target.value)}
            />
          </label>
          <button
            onClick={() => {
              if (schema.safeParse({ ...theme, custom: rules }).success)
                patch("custom", rules);
              else say("Use numeric or hex token declarations only.");
            }}
          >
            Preview rules
          </button>
          <div className="row">
            <button onClick={() => json(JSON.stringify(theme, null, 2))}>
              Edit JSON
            </button>
            <button onClick={() => read(raw)}>Preview JSON</button>
          </div>
          <textarea
            aria-label="Theme JSON"
            rows={7}
            value={raw}
            onChange={(e) => json(e.target.value)}
          />
        </details>
        <label>
          Import JSON
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f && f.size <= 1000000) read(await f.text());
              else say("File exceeds 1 MB.");
            }}
          />
        </label>
        <button
          onClick={() => {
            const url = URL.createObjectURL(
                new Blob([JSON.stringify(theme, null, 2)], {
                  type: "application/json",
                }),
              ),
              a = document.createElement("a");
            a.href = url;
            a.download = "my.lifeos-theme.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          Export JSON
        </button>
      </div>
      <aside>
        <div className="glass preview">
          <div className="between">
            <h2>Live preview</h2>
            <small>
              <span aria-live="polite">
                {dirty
                  ? failed
                    ? "Couldn't save, retrying"
                    : "Saving…"
                  : "Saved ✓"}
              </span>
              {dirty && failed && (
                <button onClick={() => error(false)}>Retry</button>
              )}
            </small>
          </div>
          <div className="hero">
            <Scene
              phase={
                b.scene.followTimeOfDay
                  ? hour < 11
                    ? 0
                    : hour < 16
                      ? 1
                      : hour < 20
                        ? 2
                        : 3
                  : 2
              }
              scene={b.scene}
            />
            <div className="intro">
              <h2>Today</h2>
              <button
                key={replay}
                className={"primary " + (m.celebrations ? "pop" : "")}
              >
                ✓ Priority complete {earned && m.particles ? "✦ ✦" : ""}
              </button>
            </div>
          </div>
          <div className="lab">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{
                  background:
                    "color-mix(in srgb,var(--tint) " +
                    Math.min(
                      100,
                      100 * (effective.opacity + i * g.level2Boost),
                    ) +
                    "%,transparent)",
                }}
              >
                L{i + 1}
              </span>
            ))}
          </div>
          <p aria-live="polite">
            {effective.ratio.toFixed(2)}:1 · {Math.round(g.opacity * 100)}% →{" "}
            {Math.round(effective.opacity * 100)}%{" "}
            {effective.opacity > g.opacity
              ? "adjusted for readability"
              : effective.ratio < 4.5
                ? "Low contrast"
                : ""}
          </p>
          <div className="row">
            <button
              className="primary"
              disabled={pending}
              onClick={() => persist("apply")}
            >
              Save theme
            </button>
            <button onClick={() => change(saved)}>Revert to last saved</button>
            <button
              onClick={() =>
                change(presets.find((p) => p.name === theme.name) || presets[0])
              }
            >
              Reset to preset
            </button>
          </div>
          <div role="status">{message}</div>
        </div>
      </aside>
    </section>
  );
}
