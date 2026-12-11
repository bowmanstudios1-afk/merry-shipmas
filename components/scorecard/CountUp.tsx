"use client";

// F9b: a scorecard number that counts up once when it first appears. Screen readers get the
// final value straight away; reduced motion shows the final value with no count.
import { useLayoutEffect, useRef } from "react";

export default function CountUp({ value, ms = 900 }: { value: number; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || value <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const eased = 1 - (1 - k) ** 3;
      el.textContent = String(Math.round(value * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    el.textContent = "0";
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.textContent = String(value);
    };
  }, [value, ms]);
  return (
    <>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
        {value}
      </span>
    </>
  );
}
