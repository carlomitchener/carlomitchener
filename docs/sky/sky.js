import { clamp } from "../num.js";
import { bird } from "./bird.js";
import { clouds } from "./clouds.js";
import { noise, rng, sheet, smooth, world } from "./core.js";
import { light } from "./light.js";
import { mood } from "./mood.js";
import { weather } from "./weather.js";
const SETTLE = 6;
export function sky(pen, search, bright, calm = false) {
  const q = new URLSearchParams(search);
  const G = world(pen, Number(q.get("seed")) || 0);
  const Mood = mood(G, bright);
  const Clouds = clouds(G, Mood);
  const Light = light(G, Mood, Clouds.veil, q);
  const Weather = weather(G, Mood, Clouds.clouds, q);
  const Bird = bird(G, Mood);
  const ctx = G.ctx;
  let grain;
  let vignette;
  let aloft = SETTLE;
  let climb = 1;
  function makeGrain() {
    const n = 512;
    const N = n * n;
    const c = sheet(n);
    const g = c.getContext("2d");
    const img = g.createImageData(n, n);
    const d = img.data;
    const a = new Float32Array(N);
    const b = new Float32Array(N);
    const m = new Float32Array(N);
    const rand = rng(G.seed + 1779033703);
    const blur = (src, dst, r) => {
      const k = 1 / (2 * r + 1);
      for (let y = 0; y < n; y++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += src[y * n + ((i + n) % n)];
        for (let x = 0; x < n; x++) {
          dst[y * n + x] = s * k;
          s += src[y * n + ((x + r + 1) % n)] - src[y * n + ((x - r + n) % n)];
        }
      }
      for (let x = 0; x < n; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += dst[((i + n) % n) * n + x];
        for (let y = 0; y < n; y++) {
          src[y * n + x] = s * k;
          s += dst[((y + r + 1) % n) * n + x] - dst[((y - r + n) % n) * n + x];
        }
      }
    };
    for (let i = 0; i < N; i++) {
      a[i] = rand() - 0.5;
      m[i] = rand() - 0.5;
    }
    blur(a, b, 1);
    blur(a, b, 1);
    blur(m, b, 9);
    blur(m, b, 9);
    let sa = 0;
    let sm = 0;
    for (let i = 0; i < N; i++) {
      sa += a[i] * a[i];
      sm += m[i] * m[i];
    }
    sa = 1 / Math.sqrt(sa / N);
    sm = 1 / Math.sqrt(sm / N);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const rel = (a[((y + n - 1) % n) * n + ((x + n - 1) % n)] - a[((y + 1) % n) * n + ((x + 1) % n)]) * sa;
        const v = 128 + (rand() - 0.5) * 28 + rel * 7 + a[i] * sa * 4 + m[i] * sm * 4;
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
        d[i * 4 + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    const p = ctx.createPattern(c, "repeat");
    const k = 256;
    const e = sheet(k);
    const h = e.getContext("2d");
    const im = h.createImageData(k, k);
    const qd = im.data;
    for (let i = 0; i < k * k; i++) {
      qd[i * 4] = qd[i * 4 + 1] = qd[i * 4 + 2] = (rand() + rand()) * 3.5;
      qd[i * 4 + 3] = 255;
    }
    h.putImageData(im, 0, 0);
    return Object.assign(p, { dither: ctx.createPattern(e, "repeat") });
  }
  function makeVignette() {
    const { W, H } = G;
    const w = Math.ceil(W / 4);
    const h = Math.ceil(H / 4);
    const c = sheet(w, h);
    const g = c.getContext("2d");
    const img = g.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = ((x + 0.5) / w) * 2 - 1;
        const v = ((y + 0.5) / h) * 2 - 1;
        const e = clamp((Math.hypot(u, v) / Math.SQRT2 - 0.42) / 0.62, 0, 1);
        const o = (y * w + x) * 4;
        const s = e * e * (3 - 2 * e);
        d[o] = 6;
        d[o + 1] = 9;
        d[o + 2] = 20;
        d[o + 3] = 255 * s * s;
      }
    g.putImageData(img, 0, 0);
    return c;
  }
  function rebuild(resized) {
    grain = grain || makeGrain();
    if (resized) vignette = makeVignette();
    Clouds.build(resized);
    Light.build(resized);
    Weather.build(resized);
    Bird.build(resized);
  }
  function size(w, h, dpr) {
    const W = w / dpr;
    const H = h / dpr;
    if (W === G.W && H === G.H && dpr === G.DPR) return;
    G.DPR = dpr;
    G.W = W;
    G.H = H;
    G.S = Math.min(W, H);
    rebuild(true);
  }
  function step(dt) {
    G.t += dt;
    aloft = clamp(aloft + dt * climb, 0, SETTLE);
    Mood.step(dt);
    Weather.air();
    Light.step(dt);
    Clouds.step(dt);
    Weather.step(dt);
    Bird.step(dt);
  }
  function bake() {
    Clouds.bake();
    Light.bake();
    Weather.bake();
    Bird.bake();
  }
  function sway(pen) {
    const { W, H, DPR, t } = G;
    const k = calm ? 0 : smooth(aloft / SETTLE);
    const rot = k * 0.018 * noise(t * 0.05, 11);
    const zoom = 1 + k * (0.04 + 0.012 * noise(t * 0.04, 13));
    const ox = k * 0.01 * W * noise(t * 0.045, 12);
    const oy = k * 0.01 * H * noise(t * 0.05, 14);
    pen.setTransform(DPR, 0, 0, DPR, 0, 0);
    pen.translate(W / 2, H / 2);
    pen.rotate(rot);
    pen.scale(zoom, zoom);
    pen.translate(-W / 2 + ox, -H / 2 + oy);
  }
  function lead(pen) {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
    sway(pen);
    G.ctx = pen;
    Bird.draw(true);
    G.ctx = ctx;
  }
  function launch(size, x, y) {
    aloft = 0;
    climb = 1;
    Bird.launch(size, x * G.W, y * G.H);
  }
  function land(size, x, y, span) {
    climb = -SETTLE / span;
    Bird.land(size, x * G.W, y * G.H, span);
  }
  function call(x, y) {
    Bird.call(x * G.W, y * G.H);
  }
  function paint() {
    const { W, H, DPR, T } = G;
    sway(ctx);
    Light.drawSky();
    Light.drawStars();
    Light.drawSun(0);
    Weather.draw(0);
    Clouds.draw(0);
    Clouds.draw(1);
    Light.drawSun(1);
    Weather.draw(3);
    Bird.draw();
    Weather.draw(1);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    Weather.draw(2);
    const dk = T.dark || 0;
    if (grain.dpr !== DPR) {
      grain.setTransform({ a: 1 / DPR, d: 1 / DPR });
      grain.dither.setTransform({ a: 1 / DPR, d: 1 / DPR });
      grain.dpr = DPR;
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.05 + 0.15 * dk;
    ctx.drawImage(vignette, 0, 0, W, H);
    ctx.fillStyle = grain;
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = Math.min(1, T.grain * 1.6);
    ctx.fillRect(0, 0, W, H);
    if (dk > 0.3) {
      ctx.fillStyle = grain.dither;
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.5 * Math.min(1, (dk - 0.3) / 0.4);
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }
  Mood.init(q);
  Bird.init(q);
  return {
    size,
    step,
    bake,
    paint,
    lead,
    launch,
    land,
    landed: Bird.landed,
    call,
    wish: Mood.wish,
    state: Mood.state,
    ink: () => G.T.bird,
  };
}
