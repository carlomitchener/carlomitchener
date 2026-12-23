import { palette } from "../num.js";
import { clamp } from "../num.js";
import { rng } from "../num.js";

export { rng };
export const TAU = Math.PI * 2;
export const P = palette;
export const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const hash = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const noise = (t, k = 0) => {
  const i = Math.floor(t) + k * 1000;
  const f = t - Math.floor(t);
  const u = f * f * (3 - 2 * f);
  return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1;
};
export const sheet = (w, h = w) => new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
export const parse = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
export const format = (rgb) =>
  `#${rgb
    .map((v) =>
      Math.round(clamp(v, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
export const mix = (a, b, t) => {
  const to = parse(b);
  return format(parse(a).map((v, i) => v + (to[i] - v) * t));
};
export const rgba = (hex, a) => `rgba(${parse(hex).join(",")},${a})`;
export const blank = () => ({
  zenith: P.black,
  mid: P.black,
  rim: P.black,
  glow: P.black,
  belt: P.black,
  body: P.black,
  shade: P.black,
  light: P.black,
  warm: P.black,
  glowA: 0,
  beltA: 0,
  haze: 0,
  cover: 0,
  grain: 0,
  dark: 0,
  rain: 0,
  snow: 0,
  storm: 0,
  fog: 0,
  leaves: 0,
  dust: 0,
  windK: 1,
  sun: false,
  solar: 0,
  lunar: 0,
  sunElev: 0,
  moon: 0,
  moonlight: 0,
  tint: "",
  bird: P.black,
  season: "",
  time: "",
  key: "",
});
export function world(ctx, seed) {
  return {
    ctx,
    W: 0,
    H: 0,
    S: 0,
    DPR: 1,
    t: 0,
    wind: { x: 1, y: 0 },
    T: blank(),
    seed,
    rnd: rng(seed),
    flash: { e: 0, x: 0, y: 0, r: 0 },
  };
}
