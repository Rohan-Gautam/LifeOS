import { z } from "zod";
import {collections} from "./collections"
import { palette, guard, ink, blend } from "./contrast";
const hex = z.string().regex(/^#[a-fA-F0-9]{6}$/),
  n = (max = 1, min = 0) => z.number().min(min).max(max),
  bool = z.boolean();
const custom = z
  .string()
  .max(1600)
  .refine((s) =>
    s
      .split(";")
      .every(
        (part) =>
          !part.trim() ||
          /^\s*(?:--[a-z][\w-]*|letter-spacing|font-weight|line-height|word-spacing)\s*:\s*(?:#[a-fA-F0-9]{6}|-?\d{1,4}(?:\.\d+)?(?:px|em|rem|%|s)?)\s*$/.test(
            part,
          ),
      ),
  );
export const materials=['Liquid Glass','Frosted/Acrylic','Crystal','Soft Clay','Brushed Metal','Paper/Linen'] as const
export const schema = z.object({
material:z.enum(materials).default('Liquid Glass'),
lighting:z.enum(['Fixed','Clock','Pointer']).default('Fixed'),
quality:z.enum(['Auto','Lite','Full']).default('Auto'),
lightAngle:n(360).default(130),
  favourites:z.array(z.string().max(48)).max(44).default([]),
schedule:z.array(z.object({hour:z.number().int().min(0).max(23),name:z.string().max(48)})).max(12).default([]),
avatar:z.string().regex(/^\/assets\/[a-f0-9-]{36}$/).optional(),custom: custom.optional(),
  version: z.literal(1),
  name: z.string().trim().min(1).max(48),
  mode: z.enum(["light", "dark", "auto"]),
  colors: z.object({
    accent: hex,
    accent2: hex,
    accent3: hex,
    success: hex,
    warning: hex,
    danger: hex,
    info: hex,
    textBody: hex.optional(),
    textStrong: hex.optional(),
    areaColors: z.object({
      career: hex,
      education: hex,
      exam: hex,
      business: hex,
      money: hex,
      health: hex,
      relocation: hex,
    }),
  }),
  surfaces: z.object({ base: hex, elev1: hex, elev2: hex }),
  background: z.object({
    mode: z.enum(["mesh", "aurora", "solid", "linear", "scene", "image"]),
    stops: z.array(hex).min(1).max(4),
    angle: n(360),
    animate: bool,
    animSpeed: n(2),
    grain: n(),
    vignette: n(),
    image: z
      .object({
        dataUrl: z
          .string()
          .max(820000)
          .regex(/^(?:data:image\/webp;base64,[a-zA-Z0-9+/]+=*|\/assets\/[a-f0-9-]{36}|\/art\/silk[0-9]{1,2}\.webp)$/),
        focalX:n(100).default(50),focalY:n(100).default(50),
        blur: n(40),
        dim: n(0.9),
        fit: z.enum(["cover", "contain"]),
        parallax: bool,
      })
      .optional(),
    scene: z.object({
      variant: z.enum(["dusk", "dawn", "forest", "ocean", "city", "minimal"]),
      followTimeOfDay: bool,
      showStars: bool,
      showClouds: bool,
    }),
  }),
  glass: z.object({
    enabled: bool,
    tint: hex,
    opacity: n(0.95, 0.05),
    blur: n(40),
    saturate: n(220, 100),
    borderColor: hex,
    borderOpacity: n(),
    highlight: n(),
    noise: n(0.2),
    shadow: n(),
    glow: n(),
    glowColor: hex,
    radius: n(36, 8),
    level2Boost: n(0.3),
    contrastGuard: z.enum(["strict", "balanced", "off"]),
  }),
  motion: z.object({
    level: z.enum(["off", "subtle", "full"]),
    speed: n(1.5, 0.5),
    ambient: bool,
    celebrations: bool,
    parallax: bool,
    particles: bool,
  }),
  typography: z.object({
    pairing: z.enum([
      "sora-inter",
      "outfit-geist",
      "jakarta-inter",
      "fraunces-inter",
    ]),
    scale: n(1.2, 0.9),
    numerals: z.literal("tabular"),
  }),
  density: z.enum(["compact", "comfortable", "spacious"]),
  accessibility: z.object({
    reduceTransparency: bool,
    highContrast: bool,
    largeText: bool,
    dyslexiaFont: bool,
  }),
});
export type ThemeConfig = z.infer<typeof schema>;
const specs = [
  [
    "Dusk Violet",
    "dark",
    "a78bfa f472b6 60a5fa",
    "0b0620 2a1458 5b2a86 c0508a",
    "14102b",
    "mesh",
    "dusk",
  ],
  [
    "Pine & Ember",
    "dark",
    "34d399 f0abfc fbbf24",
    "04201c 0b3b34 0f5c4e 3b0f3a",
    "07261f",
    "aurora",
    "forest",
  ],
  [
    "Daylight Pastel",
    "light",
    "6366f1 f59e0b 10b981",
    "eaf2ff c1e4ff ffe5c4 ffded5",
    "ffffff",
    "scene",
    "dawn",
  ],
  [
    "Midnight Ink",
    "dark",
    "38bdf8 818cf8 2dd4bf",
    "070b14",
    "0f172a",
    "solid",
    "city",
  ],
  [
    "Sakura Mist",
    "light",
    "ec4899 8b5cf6 f97316",
    "fff1f5 fbd5e5 e9d5ff ffe4d6",
    "ffffff",
    "mesh",
    "ocean",
  ],
  [
    "Mono Focus",
    "auto",
    "e5e7eb 9ca3af d1d5db",
    "111216",
    "17181c",
    "solid",
    "minimal",
  ],
];
export const presets = specs.map(
  ([name, mode, acc, bg, t, kind, variant], i) => {
    const [accent, accent2, accent3] = acc.split(" ").map((x) => "#" + x),
      stops = bg.split(" ").map((x) => "#" + x),
      tint = "#" + t;
    return schema.parse({
      version: 1,
      name,
      mode,
      colors: {
        accent,
        accent2,
        accent3,
        success: "#51dec0",
        warning: "#ffca78",
        danger: "#fc819f",
        info: "#71b9ff",
        areaColors: {
          career: accent,
          education: accent3,
          exam: accent2,
          business: "#ffa371",
          money: "#37d9ae",
          health: "#a1cd67",
          relocation: "#ffdd99",
        },
      },
      surfaces: {
        base: stops[0],
        elev1: tint,
        elev2: blend(accent, tint, 0.12),
      },
      background: {
        mode: kind,
        stops,
        angle: 135,
        animate: i !== 5,
        animSpeed: 1,
        grain: 0.06,
        vignette: 0.12,
        scene: {
          variant,
          followTimeOfDay: true,
          showStars: true,
          showClouds: true,
        },
      },
      glass: {
        enabled: i !== 5,
        tint,
        opacity: [0.55, 0.6, 0.62, 0.72, 0.55, 0.9][i],
        blur: [22, 18, 16, 10, 20, 0][i],
        saturate: 160,
        borderColor: "#ffffff",
        borderOpacity: mode === "light" ? 0.7 : 0.14,
        highlight: 0.18,
        noise: 0.03,
        shadow: 0.2,
        glow: i === 1 ? 0.35 : 0,
        glowColor: accent2,
        radius: i === 3 ? 16 : 26,
        level2Boost: 0.12,
        contrastGuard: "strict",
      },
      motion: {
        level: i === 5 ? "off" : "subtle",
        speed: 1,
        ambient: true,
        celebrations: true,
        parallax: true,
        particles: true,
      },
      typography: { pairing: "outfit-geist", scale: 1, numerals: "tabular" },
      density: "comfortable",
      accessibility: {
        reduceTransparency: false,
        highContrast: false,
        largeText: false,
        dyslexiaFont: false,
      },
    });
  },
);
for(const [i,collection] of collections.entries()){
for(const [j,[name,a,base,glow]] of collection.themes.entries()){
if(!a)continue
const light=['Cloud Nine','Spring Bloom','Winter Frost','High Contrast Light'].includes(name)||i===5
const p=structuredClone(presets[light?2:0]),minimal=i===6||i===8||base===glow
p.name=name
p.material=materials[[2,1,0,2,5,3,4,0,5][i]]
p.colors={...p.colors,...palette('#'+a)}
p.colors.areaColors={...p.colors.areaColors,career:p.colors.accent,education:p.colors.accent2,exam:p.colors.accent3}
p.surfaces.base='#'+base
p.glass.tint='#'+base
p.glass.glowColor=p.colors.accent
p.glass.glow=minimal?0:.08+j*.04
p.glass.radius=minimal?14:18+j*3
p.glass.enabled=!minimal
p.background.stops=['#'+base,'#'+glow,blend('#'+a,'#'+base,.35)]
p.background.mode=minimal?'solid':i%2?'mesh':'aurora'
p.background.scene.variant=(['dusk','forest','ocean','city','dusk','dawn','minimal','dawn','minimal'] as const)[i]
p.background.animSpeed=minimal?0:.5+j*.18
if(minimal)p.motion.level='off'
p.accessibility.highContrast=name.startsWith('High Contrast')
p.accessibility.dyslexiaFont=name==='Dyslexia-Friendly'
if(name==='Auto Day Cycle')p.schedule=[{hour:6,name:'Daylight Pastel'},{hour:17,name:'Dusk Violet'},{hour:22,name:'Low-Blue Night'}]
presets.push(schema.parse(p))
}}
export function scheduled(t:ThemeConfig,zone:string,now=new Date()){
const h=Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',timeZone:zone}).format(now))
const slots=[...t.schedule].sort((a,b)=>a.hour-b.hour)
const slot=slots.filter(s=>s.hour<=h).at(-1)||slots.at(-1)
return presets.find(p=>p.name===slot?.name)||t
}
export function migrateTheme(raw: unknown) {
  let obj;
  try {
    obj = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return presets[0];
  }
  const result = schema.safeParse(
    obj?.version === 0 ? { ...presets[0], ...obj, version: 1 } : obj,
  );
  return result.success ? result.data : presets[0];
}
export function variables(t: ThemeConfig, light = t.mode === "light") {
  const { colors: c, glass: g, background: b, accessibility: a, motion: m } = t;
  const opposite = light !== (ink(g.tint) === "#000000"),
    tint = opposite ? (light ? "#ffffff" : "#121225") : g.tint;
  const solid = a.reduceTransparency || !g.enabled || a.highContrast;
  const fg = light ? "#16162b" : "#faf8ff";
  const effective = guard(
    tint,
    solid ? 1 : g.opacity,
    a.highContrast ? ink(tint) : c.textBody || fg,
    a.highContrast ? ink(tint) : blend(fg, tint, 0.79),
    a.highContrast ? "strict" : g.contrastGuard,
  );
  const [base, s = base, u = s, v = u] = b.stops;
  const family = {
    "outfit-geist": "Outfit Variable",
    "jakarta-inter": "Plus Jakarta Sans Variable",
    "sora-inter": "Sora Variable",
    "fraunces-inter": "Fraunces Variable",
  }[t.typography.pairing];
  const bg =
    b.mode === "solid"
      ? opposite
        ? tint
        : base
      : b.mode === "aurora"
        ? "radial-gradient(ellipse at 35% 0%," +
          u +
          ",transparent 65%),linear-gradient(" +
          b.angle +
          "deg," +
          base +
          "," +
          v +
          "," +
          s +
          ")"
        : b.mode === "linear" || b.mode === "scene"
          ? "linear-gradient(" +
            b.angle +
            "deg," +
            [base, s, u, v].join(",") +
            ")"
          : "radial-gradient(ellipse at 85% 0%," +
            v +
            "88,transparent 53%),radial-gradient(ellipse at 15% 20%," +
            u +
            "a0,transparent 58%),linear-gradient(" +
            b.angle +
            "deg," +
            base +
            "," +
            s +
            ")";
  const index=materials.indexOf(t.material)
const collection=collections.findIndex(c=>c.themes.some(([n])=>n===t.name))
const variation=collections[collection]?.themes.findIndex(([n])=>n===t.name)||0
const scene=collection<0||t.name==='Dusk Violet'?null:Math.min(7,collection)*2+variation%2
const vars: Record<string, string | number> = {
panorama:scene===null?'url(/art/alpine.webp)':'url(/art/scene'+scene+'.webp)',
mobile:scene===null?'url(/art/alpine.webp)':'url(/art/small'+scene+'.webp)',
avatar:t.avatar?'url('+t.avatar+')':'none',
focal:(b.image?.focalX??50)+'% '+(b.image?.focalY??50)+'%',
shine:solid?0:[1,.6,1.55,.5,.85,.25][index],
finish:solid?'none':['linear-gradient(150deg,transparent, rgb(255 255 255/.025))','repeating-radial-gradient(rgb(255 255 255/.045),transparent 3px)','linear-gradient(55deg,transparent 48%,rgb(255 255 255/.075) 52%,transparent 65%)','linear-gradient(145deg,rgb(255 255 255/.12),rgb(0 0 0/.1))','repeating-linear-gradient(0deg,rgb(255 255 255/.05) 0 1px,transparent 1px 3px)','repeating-linear-gradient(90deg,rgb(245 204 150/.08) 0 2px,transparent 2px 5px)'][index],
lighting:t.lighting,quality:t.quality,direction:t.lightAngle+'deg',
    heading: a.dyslexiaFont ? "Verdana" : family,
    body: a.dyslexiaFont
      ? "Verdana"
      : t.typography.pairing === "outfit-geist"
        ? "Geist Variable"
        : "Inter Variable",
    celebrate: m.celebrations ? "pop" : "none",
    noise: g.noise,
    wall:
      b.mode === "image" && b.image ? 'url("' + b.image.dataUrl + '")' : "none",
    fit: b.image?.fit || "cover",
    dim: b.image?.dim || 0,
    "image-blur": (b.image?.blur || 0) + "px",
    base: t.surfaces.base,
    bg,
    ink: effective.body,
    muted: effective.muted,
    accent: c.accent,
    second: c.accent2,
    third: c.accent3,
    on: ink(c.accent),
    success: c.success,
    warning: c.warning,
    danger: c.danger,
    info: c.info,
    ...c.areaColors,
    tint,
    "glass-opacity-effective": effective.opacity,
    boost: g.level2Boost,
    blur: (solid ? 0 : Math.min(40,g.blur*[1,1.5,.52,.16,.24,0][index])) + "px",
    sat: g.saturate + "%",
    line: g.borderColor,
    edge: a.highContrast ? 1 : g.borderOpacity,
    highlight: g.highlight,
    shadow: g.shadow,
    glow: g.glow,
    halo: g.glowColor,
    radius: g.radius + "px",
    space: { compact: 14, comfortable: 22, spacious: 30 }[t.density] + "px",
    scale: t.typography.scale * (a.largeText ? 1.15 : 1),
    duration:
      m.level === "off"
        ? "0s"
        : (m.level === "full" ? 290 : 170) / m.speed + "ms",
    ambient:
      m.ambient && m.level !== "off" && b.animate && b.animSpeed
        ? "running"
        : "paused",
    speed: 30 / (b.animSpeed || 1) + "s",
    grain: b.grain,
    vignette: b.vignette,
  };
  return {
    effective,
    css: Object.entries(vars)
      .map(([k, x]) => "--" + k + ":" + x)
      .join(";"),
  };
}
export function themeCSS(t: ThemeConfig) {
  return (
    ":root{" +
    variables(t).css +
    "}" +
    (t.mode === "auto"
      ? "@media(prefers-color-scheme:light){:root{" +
        variables(t, true).css +
        "}}"
      : "") +
    (t.custom ? ".user-theme{" + t.custom + "}" : "")
  );
}
let frame = 0;
export function applyTheme(t: ThemeConfig) {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    const style = document.getElementById("theme-vars");
    if (style) style.textContent = themeCSS(t);
    document.documentElement.dataset.motion = t.motion.level;
  });
}
