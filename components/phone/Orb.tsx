"use client";

// F9b: the call screen's particle orb. Canvas 2D, no library.
// scatter: loose dots that pulse like a ring tone. gather: dots drift in (connecting).
// sphere: the live call. Persona speaking = sphere swells, rings travel outward, surface wobbles.
// Caller speaking = sphere tightens, spikes pull inward, the whole thing spins faster.
// dust: hang-up, the sphere blows away, then onDissolved fires.
// Pauses off-screen and in hidden tabs. Reduced motion: one still frame per state change.
import { useEffect, useRef } from "react";
import type { Speaking } from "@/lib/call-hooks";
import styles from "./orb.module.css";

export type OrbMode = "scatter" | "gather" | "sphere" | "dust";

type Props = {
  mode: OrbMode;
  speaking: Speaking;
  /** Caller loudness 0..1 from the mic; null when it can't be measured. */
  callerLevel?: () => number | null;
  /** Persona loudness 0..1 from the wire; null until lib/voice exposes it (faked meanwhile). */
  personaLevel?: () => number | null;
  onDissolved?: () => void;
  /** Overrides the default size (orb.module.css .wrap). */
  className?: string;
};

/** cubic-bezier(0.22, 1, 0.36, 1), the site's ease. */
function makeEase(x1: number, y1: number, x2: number, y2: number) {
  const bx = (t: number) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const by = (t: number) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 14; i++) {
      t = (lo + hi) / 2;
      if (bx(t) < x) lo = t;
      else hi = t;
    }
    return by(t);
  };
}
const ease = makeEase(0.22, 1, 0.36, 1);

/** Speech-like loudness when the wire gives none: syllables on top of phrases. */
function fakeEnvelope(t: number) {
  const syll = Math.abs(Math.sin(t * 8.7)) * 0.55 + Math.abs(Math.sin(t * 13.1 + 1.3)) * 0.25;
  const phrase = 0.55 + 0.45 * Math.sin(t * 1.9 + 0.7);
  return Math.min(1, 0.25 + syll * phrase);
}

const BUCKETS = 6;
const TILT = 0.38;
const TRANSITION = 1.3; // seconds per particle
const STAGGER = 0.6; // spread of start times
const DUST = 1.7; // seconds until onDissolved

export default function Orb(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  const pokeRef = useRef<() => void>(() => {});
  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    let w = 0;
    let h = 0;
    let dpr = 1;
    let n = 0;
    let ux = new Float32Array(0);
    let uy = ux;
    let uz = ux;
    let sx = ux;
    let sy = ux;
    let seed = ux;
    let delay = ux;
    let form = ux;
    let from = ux;
    let dvx = ux;
    let dvy = ux;
    let bx: Float32Array[] = [];
    let by: Float32Array[] = [];
    const counts = new Int32Array(BUCKETS);

    let t = 0;
    let last = 0;
    let raf = 0;
    let visible = true;
    let mode: OrbMode | null = null;
    let transStart = 0;
    let dustStart = 0;
    let dissolvedFired = false;
    let rot = 0;
    let pL = 0;
    let cL = 0;

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2) return false;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.round(rect.width * dpr);
      h = Math.round(rect.height * dpr);
      canvas.width = w;
      canvas.height = h;
      // Cap by screen size: ~1 dot per 90 css px², 450..1200.
      const next = Math.max(450, Math.min(1200, Math.round((rect.width * rect.height) / 90)));
      if (next === n) return true;
      n = next;
      ux = new Float32Array(n);
      uy = new Float32Array(n);
      uz = new Float32Array(n);
      sx = new Float32Array(n);
      sy = new Float32Array(n);
      seed = new Float32Array(n);
      delay = new Float32Array(n);
      form = new Float32Array(n);
      from = new Float32Array(n);
      dvx = new Float32Array(n);
      dvy = new Float32Array(n);
      bx = Array.from({ length: BUCKETS }, () => new Float32Array(n));
      by = Array.from({ length: BUCKETS }, () => new Float32Array(n));
      const golden = Math.PI * (3 - Math.sqrt(5));
      // Scatter is a jittered grid over the whole canvas: the site's dot-field.
      const cols = Math.max(1, Math.round(Math.sqrt((n * rect.width) / rect.height)));
      const rows = Math.ceil(n / cols);
      const order = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5);
      const initial = propsRef.current.mode === "sphere" ? 1 : 0;
      for (let i = 0; i < n; i++) {
        // Fibonacci sphere: even spacing.
        const y = 1 - (i / (n - 1)) * 2;
        const r = Math.sqrt(1 - y * y);
        ux[i] = Math.cos(golden * i) * r;
        uy[i] = y;
        uz[i] = Math.sin(golden * i) * r;
        const cell = order[i];
        const gx = ((cell % cols) + 0.5 + (Math.random() - 0.5) * 0.7) / cols;
        const gy = (Math.floor(cell / cols) + 0.5 + (Math.random() - 0.5) * 0.7) / rows;
        sx[i] = (gx * 2 - 1) * 0.96;
        sy[i] = (gy * 2 - 1) * 0.92;
        seed[i] = Math.random();
        delay[i] = Math.random();
        form[i] = initial;
        from[i] = initial;
        const out = 0.6 + Math.random() * 1.4;
        dvx[i] = ux[i] * out + (Math.random() - 0.5) * 0.6;
        dvy[i] = uy[i] * out * 0.5 - 0.9 - Math.random() * 0.9;
      }
      return true;
    };

    const draw = (dt: number) => {
      const p = propsRef.current;
      const still = reduced.matches;
      if (p.mode !== mode) {
        for (let i = 0; i < n; i++) from[i] = form[i];
        transStart = t;
        if (p.mode === "dust") dustStart = t;
        mode = p.mode;
      }
      const target = mode === "scatter" ? 0 : mode === "gather" ? 0.3 : 1;

      // Loudness. Persona: wire getter when it exists, else a fake envelope. Caller: the mic.
      const personaRaw = p.personaLevel?.() ?? null;
      const callerRaw = p.callerLevel?.() ?? null;
      const pTarget = p.speaking.persona ? (personaRaw ?? fakeEnvelope(t)) : 0;
      const cTarget = p.speaking.caller
        ? callerRaw == null
          ? fakeEnvelope(t * 1.17 + 4) * 0.85
          : 0.35 + 0.65 * callerRaw
        : (callerRaw ?? 0) * 0.3;
      if (still) {
        pL = p.speaking.persona ? 0.5 : 0;
        cL = p.speaking.caller ? 0.5 : 0;
      } else {
        pL += (pTarget - pL) * (1 - Math.exp(-dt * (pTarget > pL ? 16 : 4)));
        cL += (cTarget - cL) * (1 - Math.exp(-dt * (cTarget > cL ? 16 : 4)));
        rot += dt * (0.16 + cL * 1.1);
      }

      const cx = w / 2;
      const cy = h / 2;
      const half = Math.min(w, h) / 2;
      const R = half * 0.7;
      const breath = still ? 0 : 0.02 * Math.sin(t * 1.15);
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const cosT = Math.cos(TILT);
      const sinT = Math.sin(TILT);
      // Ring tone: waves roll out from the centre in two bursts, then a pause.
      const ringing = mode === "scatter" && !still;
      const ringEnv = ringing ? Math.max(0, Math.sin(((t % 2.6) / 1.4) * Math.PI)) * Number(t % 2.6 < 1.4) : 0;
      const dustT = mode === "dust" ? t - dustStart : 0;
      const dot = Math.max(1.5, 1.6 * dpr);

      counts.fill(0);
      for (let i = 0; i < n; i++) {
        // Form blend (scatter <-> sphere), staggered per dot.
        let f: number;
        if (still) f = target;
        else {
          const k = ease((t - transStart - delay[i] * STAGGER) / TRANSITION);
          f = from[i] + (target - from[i]) * k;
        }
        form[i] = f;

        // Sphere position: rotate about Y, then tilt about X.
        const x0 = ux[i] * cosR + uz[i] * sinR;
        const z0 = -ux[i] * sinR + uz[i] * cosR;
        const y1 = uy[i] * cosT - z0 * sinT;
        const z1 = uy[i] * sinT + z0 * cosT;

        let rad = 1 + breath;
        if (pL > 0.001) {
          // Outward rings travelling from the front of the sphere, plus a noisy surface.
          const ang = Math.acos(Math.max(-1, Math.min(1, z1)));
          const ripple = Math.sin(ang * 6 - t * 8);
          const noise = Math.sin(ux[i] * 2.3 + t * 2.1) * Math.sin(uy[i] * 2.1 - t * 1.6) + Math.sin(uz[i] * 2.7 + t * 1.3) * 0.5;
          rad += pL * (0.14 + 0.09 * ripple + 0.12 * noise);
        }
        if (cL > 0.001) {
          // Tighter, with spikes pulled into the core.
          const spike = Math.sin(ux[i] * 7 + t * 4.3) * Math.sin(uy[i] * 6 - t * 5.1) * Math.sin(uz[i] * 7 + t * 3.2);
          rad -= cL * (0.16 + 0.6 * Math.max(0, spike));
        }
        const persp = 1 + z1 * 0.18;
        let px = cx + x0 * R * rad * persp;
        let py = cy + y1 * R * rad * persp;
        let alpha = 0.08 + 0.92 * ((z1 + 1) / 2) ** 1.6;

        if (f < 0.999) {
          const drift = still ? 0 : 1;
          const qx = cx + sx[i] * cx + drift * Math.sin(t * 0.31 + seed[i] * 6.3) * 4 * dpr;
          const qy = cy + sy[i] * cy + drift * Math.cos(t * 0.27 + seed[i] * 5.1) * 4 * dpr;
          let qa = 0.3;
          if (ringEnv > 0) {
            const dist = Math.hypot(qx - cx, qy - cy) / half;
            qa += 0.65 * ringEnv * Math.max(0, Math.sin(dist * 7 - t * 9)) ** 4;
          }
          px = qx + (px - qx) * f;
          py = qy + (py - qy) * f;
          alpha = qa + (alpha - qa) * f;
        }

        if (mode === "dust") {
          const d = dustT - delay[i] * 0.45;
          if (d > 0) {
            const go = d * d * 0.9 + d * 0.5;
            px += dvx[i] * go * R;
            py += dvy[i] * go * R;
            alpha *= Math.max(0, 1 - d / 1.1);
          }
        }
        if (alpha <= 0.02) continue;
        const b = Math.min(BUCKETS - 1, Math.floor(alpha * BUCKETS));
        const c = counts[b]++;
        bx[b][c] = px;
        by[b][c] = py;
      }

      ctx.clearRect(0, 0, w, h);
      for (let b = 0; b < BUCKETS; b++) {
        const c = counts[b];
        if (!c) continue;
        ctx.fillStyle = `rgba(242,242,240,${((b + 0.5) / BUCKETS).toFixed(3)})`;
        const xs = bx[b];
        const ys = by[b];
        // Fainter (further back) dots are drawn smaller too.
        const size = dot * (0.7 + 0.5 * (b / (BUCKETS - 1)));
        for (let j = 0; j < c; j++) ctx.fillRect(xs[j] - size / 2, ys[j] - size / 2, size, size);
      }

      if (mode === "dust" && !dissolvedFired && (still || dustT > DUST)) {
        dissolvedFired = true;
        if (still) ctx.clearRect(0, 0, w, h);
        propsRef.current.onDissolved?.();
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      t += dt;
      draw(dt);
      raf = shouldRun() ? requestAnimationFrame(frame) : 0;
    };

    const shouldRun = () => visible && !document.hidden && !reduced.matches && !dissolvedFired && n > 0;
    const start = () => {
      if (raf || !shouldRun()) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const poke = () => {
      if (!n && !build()) return;
      if (reduced.matches) draw(0);
      else start();
    };
    pokeRef.current = poke;

    const ro = new ResizeObserver(() => {
      if (build()) poke();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) poke();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : poke());
    document.addEventListener("visibilitychange", onVis);
    const onReduced = () => {
      stop();
      poke();
    };
    reduced.addEventListener("change", onReduced);
    poke();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      reduced.removeEventListener("change", onReduced);
    };
  }, []);

  // Wake the loop (or redraw the still frame) whenever the state changes.
  const { mode, speaking } = props;
  useEffect(() => {
    pokeRef.current();
  }, [mode, speaking.caller, speaking.persona]);

  return (
    <div className={props.className ?? styles.wrap} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
