const rgb = (s: string) =>
  [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const hex = (v: number[]) =>
  "#" +
  v
    .map((x) =>
      Math.round(Math.min(1, Math.max(0, x)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const linear = (x: number) =>
  x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
export function blend(a: string, b: string, t: number) {
  return hex(rgb(a).map((x, i) => x * t + rgb(b)[i] * (1 - t)));
}
export function luminance(s: string) {
  const [r, g, b] = rgb(s).map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a: string, b: string) {
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05;
  return Math.max(x / y, y / x);
}
export function ink(c: string) {
  return luminance(c) > 0.179 ? "#000000" : "#ffffff";
}
export function lch(c: string) {
  const [r, g, b] = rgb(c).map(linear);
  const l = Math.cbrt(0.41222147 * r + 0.53633254 * g + 0.05144599 * b),
    m = Math.cbrt(0.2119035 * r + 0.68069955 * g + 0.10739695 * b),
    s = Math.cbrt(0.08830246 * r + 0.28171884 * g + 0.6299787 * b);
  const a = 1.9779985 * l - 2.4285922 * m + 0.4505937 * s,
    d = 0.025904 * l + 0.7827718 * m - 0.8086758 * s;
  return [
    0.2104543 * l + 0.7936178 * m - 0.004072 * s,
    Math.hypot(a, d),
    ((Math.atan2(d, a) * 180) / Math.PI + 360) % 360,
  ];
}
export function color(L: number, C: number, H: number) {
  const a = C * Math.cos((H * Math.PI) / 180),
    b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.39633778 * a + 0.21580376 * b) ** 3,
    m = (L - 0.10556135 * a - 0.06385417 * b) ** 3,
    s = (L - 0.08948418 * a - 1.29148555 * b) ** 3;
  return hex(
    [
      4.07674166 * l - 3.30771159 * m + 0.23096993 * s,
      -1.268438 * l + 2.6097574 * m - 0.3413194 * s,
      -0.0041961 * l - 0.70341861 * m + 1.7076147 * s,
    ].map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)),
  );
}
export function palette(accent: string) {
  const [l, c, h] = lch(accent),
    rotate = (angle: number) => color(l, c, h + angle);
  return {
    accent,
    accent2: rotate(58),
    accent3: rotate(-64),
    success: color(l, c, 156),
    warning: color(l, c, 80),
    danger: color(l, c, 24),
    info: color(l, c, 246),
  };
}
export function guard(
  tint: string,
  chosen: number,
  body: string,
  muted: string,
  mode: string,
) {
  let opacity = chosen;
  const score = (text: string) =>
    Math.min(
      ...["#ffffff", "#000000"].map((bg) =>
        contrastRatio(text, blend(tint, bg, opacity)),
      ),
    );
  const minimum = mode === "strict" ? 4.5 : mode === "balanced" ? 3.5 : 0;
  if (contrastRatio(body, tint) < minimum) body = ink(tint);
  if (contrastRatio(muted, tint) < minimum) muted = body;
  while (opacity < 1 && Math.min(score(body), score(muted)) < minimum)
    opacity = Math.min(1, opacity + 0.01);
  return { opacity, body, muted, ratio: Math.min(score(body), score(muted)) };
}
