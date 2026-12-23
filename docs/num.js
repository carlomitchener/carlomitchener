export const palette = {
  black: "#000000",
  white: "#ffffff",
  red: "#ff3d40",
  orange: "#ff8f2c",
  yellow: "#ffd100",
  green: "#32cc58",
  mint: "#00d1bb",
  teal: "#00cad8",
  cyan: "#1ec9f3",
  blue: "#008cff",
  indigo: "#6768fa",
  purple: "#d332e9",
  pink: "#ff325a",
  brown: "#b18462",
  gray: "#8e8e93",
};

export const clamp = (value, lo = 0, hi = 1) => (value < lo ? lo : Math.min(value, hi));

export const lerp = (a, b, t) => a + (b - a) * t;

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

export function luminance(color) {
  const [r, g, b] = color.map((v) => linear(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
