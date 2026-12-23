import { palette } from "./num.js";
import recipe from "./recipe.js";

export const BIRD = recipe;

const NS = "http://www.w3.org/2000/svg";
const WEDGES = 360;

const dir = (deg) => [Math.cos((deg * Math.PI) / 180), -Math.sin((deg * Math.PI) / 180)];
const num = (v) => Math.round(v * 100) / 100;

const el = (tag, attrs, parent) => {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent?.appendChild(node);
  return node;
};

export function flatten(cubics, n = 8) {
  const out = [];
  for (const [p0, p1, p2, p3] of cubics)
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const u = 1 - t;
      const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      out.push([0, 1].map((k) => a * p0[k] + b * p1[k] + c * p2[k] + d * p3[k]));
    }
  return out;
}

export const width = ({ outline }) => Math.max(...outline.cubics.flat().map(([x]) => x));

function path() {
  const { center, height } = BIRD.bird;
  const half = width(BIRD) / 2;
  const at = ([x, y]) => `${num(center[0] + (x - half) * height)},${num(center[1] + (y - 0.5) * height)}`;
  const [first] = BIRD.outline.cubics;
  return `M${at(first[0])}${BIRD.outline.cubics.map(([, a, b, c]) => `C${at(a)} ${at(b)} ${at(c)}`).join("")}Z`;
}

function hue(turn) {
  const names = BIRD.gradient.colors;
  const place = turn * names.length;
  const i = Math.floor(place);
  const [a, b] = [i, i + 1].map((k) => {
    const hex = palette[names[k % names.length]];
    return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  });
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * (place - i))).join(" ")})`;
}

export function emblem(wide = 1, high = 1) {
  const side = BIRD.canvas;
  const short = Math.min(wide, high);
  const [w, h] = [num((side * wide) / short), num((side * high) / short)];
  const [x, y] = [num((side - w) / 2), num((side - h) / 2)];
  const svg = el("svg", { xmlns: NS, viewBox: `${x} ${y} ${w} ${h}`, role: "img", "aria-label": "The Bird" });
  const defs = el("defs", {}, svg);
  el("path", { id: "bird", d: path() }, defs);
  const [cx, cy] = BIRD.gradient.center;
  const wheel = el("g", { id: "wheel" }, defs);
  const reach = Math.hypot(w, h);
  const step = 360 / WEDGES;
  for (let i = 0; i < WEDGES; i++) {
    const [a, b] = [dir(i * step), dir((i + 1.5) * step)].map(
      ([u, v]) => `${num(cx + reach * u)},${num(cy + reach * v)}`,
    );
    el("path", { d: `M${cx},${cy}L${a}L${b}Z`, fill: hue((i + 0.5) / WEDGES) }, wheel);
  }
  el("rect", { class: "ground", x, y, width: w, height: h, fill: palette.black }, svg);
  const glow = el("g", { class: "glow" }, svg);
  for (const [i, { shape, radius, sigma }] of BIRD.glow.entries()) {
    const clip = el("clipPath", { id: `clip-${i}` }, defs);
    if (shape === "disc") el("circle", { cx, cy, r: radius }, clip);
    else el("use", { href: "#bird" }, clip);
    const box = { filterUnits: "userSpaceOnUse", x, y, width: w, height: h, "color-interpolation-filters": "sRGB" };
    el("feGaussianBlur", { stdDeviation: sigma }, el("filter", { id: `blur-${i}`, ...box }, defs));
    const cut = el("g", { "clip-path": `url(#clip-${i})` }, el("g", { filter: `url(#blur-${i})` }, glow));
    el("use", { href: "#wheel" }, cut);
  }
  const fringe = el("g", { class: "fringe" }, svg);
  const [ux, uy] = dir(BIRD.fringe.angle);
  for (const [i, name] of [...BIRD.fringe.colors.entries()].reverse()) {
    const by = -(i + 1) * BIRD.fringe.step;
    el("use", { href: "#bird", fill: palette[name], transform: `translate(${num(by * ux)} ${num(by * uy)})` }, fringe);
  }
  el("use", { class: "top", href: "#bird", fill: palette.black }, svg);
  return svg;
}

export const FRAME = {
  size: BIRD.bird.height / BIRD.canvas,
  dx: BIRD.bird.center[0] / BIRD.canvas - 0.5,
  dy: BIRD.bird.center[1] / BIRD.canvas - 0.5,
};
