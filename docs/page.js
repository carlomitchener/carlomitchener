import { emblem, FRAME } from "./emblem.js";
import { sky } from "./sky/sky.js";

const HZ = 60;
const LATE = 6;
const TALL = 900;
const FINE = 2;
const SPAN = 0.3;
const TAKEOFF = 2600;
const LANDING = 1.5;
const QUIET = 4000;
const ODDS = [
  ["dawn", "clear"],
  ["morning", "clear"],
  ["dusk", "clear"],
  ["dusk", "cloudy"],
];

const root = document.documentElement;
const still = document.querySelector("#still");
const [air, lead] = ["#air", "#lead"].map((id) => document.querySelector(id));
const fly = document.querySelector("#fly");
const back = document.querySelector("#back");
const asks = [...document.querySelectorAll("[data-time], [data-weather]")];
const seed = Math.floor(Math.random() * 2 ** 32);
const [time, weather] = ODDS[seed % ODDS.length];

let live = null;
let flying = false;
let landing = false;
let left = 0;
let last = 0;
let owed = 0;
let shown = "";
let quiet = 0;
let beat = 0;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

const pens = [air, lead].map((one) => one.getContext("2d"));

function fit() {
  still.replaceChildren(emblem(innerWidth, innerHeight));
  const dpr = Math.min(devicePixelRatio || 1, FINE);
  const [w, h] = [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)];
  for (const one of [air, lead]) Object.assign(one, { width: w, height: h });
  live?.size(w, h, Math.max(1, Math.min(w, h) / TALL));
}

function wake() {
  const query = new URLSearchParams({ seed, time, weather, auto: 1, season: "summer" });
  live = sky(pens[0], String(query), () => false, calm.matches);
  fit();
  live.bake();
}

function mark() {
  const { weather: now, day } = live.state;
  const hours = { dawn: 0.24, noon: 0.5, dusk: 0.8, night: 1 };
  const near = Object.keys(hours).find(
    (one) => Math.min(Math.abs(day - hours[one]), 1 - Math.abs(day - hours[one])) < 0.045,
  );
  for (const one of asks)
    one.setAttribute("aria-pressed", one.dataset.time ? one.dataset.time === near : one.dataset.weather === now);
}

function frame(at) {
  beat = requestAnimationFrame(frame);
  owed = Math.min(owed + ((at - last) / 1000) * HZ, LATE);
  last = at;
  for (; owed >= 1; owed--) live.step(1 / HZ);
  live.paint();
  if (left > at || landing) live.lead(pens[1]);
  else if (left) {
    left = 0;
    root.dataset.state = "flight";
  }
  if (landing && live.landed()) settle();
  const ink = live.ink();
  if (ink !== shown) {
    shown = ink;
    root.style.setProperty("--sky-ink", ink);
  }
  mark();
}

function settle() {
  cancelAnimationFrame(beat);
  landing = false;
  root.dataset.state = "still";
  fly.focus({ preventScroll: true });
}

function spot() {
  const [w, h] = [innerWidth, innerHeight];
  const short = Math.min(w, h);
  return [FRAME.size / SPAN, 0.5 + (FRAME.dx * short) / w, 0.5 + (FRAME.dy * short) / h];
}

function stir() {
  root.toggleAttribute("data-quiet", false);
  clearTimeout(quiet);
  quiet = setTimeout(() => root.toggleAttribute("data-quiet", flying), QUIET);
}

function launch() {
  if (flying || landing) return;
  if (!live) wake();
  live.launch(...spot());
  flying = true;
  owed = 0;
  last = performance.now();
  left = last + (calm.matches ? 0 : TAKEOFF);
  live.paint();
  live.lead(pens[1]);
  root.dataset.state = "takeoff";
  beat = requestAnimationFrame(frame);
  stir();
}

function land() {
  if (!flying) return;
  flying = false;
  left = 0;
  clearTimeout(quiet);
  root.toggleAttribute("data-quiet", false);
  if (calm.matches) settle();
  else {
    live.land(...spot(), LANDING);
    live.lead(pens[1]);
    landing = true;
    root.dataset.state = "landing";
  }
}

fit();
addEventListener("resize", fit);
for (const one of ["pointermove", "pointerdown"]) addEventListener(one, () => flying && stir());
addEventListener("keydown", ({ key }) => {
  if (key === "Escape") land();
  else if (flying) stir();
});
still.addEventListener("click", launch);
fly.addEventListener("click", launch);
back.addEventListener("click", land);
air.addEventListener("click", ({ clientX, clientY }) => {
  if (flying) live.call(clientX / innerWidth, clientY / innerHeight);
});
for (const one of asks) one.addEventListener("click", () => live.wish({ ...one.dataset }));
requestIdleCallback?.(() => live || wake(), { timeout: 1500 });
