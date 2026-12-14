"use client";

import { useEffect, useRef } from "react";
import HeroOrb from "@/components/phone/HeroOrb";
import styles from "./hero-effects.module.css";

export function RevealHeadline() {
  const rootRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const section = rootRef.current?.closest("section");
      if (!section || !rootRef.current) return;
      const rect = section.getBoundingClientRect();
      // Complete the reveal while both lines are still visible.
      const start = rect.top + window.scrollY;
      const progress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, start + 45)));
      rootRef.current.style.setProperty("--reveal", `${progress * 100}%`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <h1 ref={rootRef} id="headline" className={styles.headline}>
      <span>Practice the call</span>
      <span className={styles.revealLine}>
        <span className={styles.revealBase}>before it counts.</span>
        <span className={styles.revealFill} aria-hidden="true">before it counts.</span>
      </span>
    </h1>
  );
}

const PARTICLES = Array.from({ length: 28 }, (_, index) => ({
  x: (index * 37 + 11) % 100,
  y: (index * 61 + 7) % 100,
  delay: (index % 8) * -0.24,
}));

export function InteractiveHeroOrb() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const updateScroll = () => {
      frame = 0;
      const root = rootRef.current;
      if (!root) return;
      const progress = Math.min(1, window.scrollY / window.innerHeight);
      root.style.setProperty("--scroll-turn", `${progress * 34}deg`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    root.style.setProperty("--tilt-x", `${y * -12}deg`);
    root.style.setProperty("--tilt-y", `${x * 14}deg`);
    root.style.setProperty("--shift-x", `${x * 18}px`);
    root.style.setProperty("--shift-y", `${y * 18}px`);
  };

  const reset = () => {
    const root = rootRef.current;
    root?.style.setProperty("--tilt-x", "0deg");
    root?.style.setProperty("--tilt-y", "0deg");
    root?.style.setProperty("--shift-x", "0px");
    root?.style.setProperty("--shift-y", "0px");
  };

  return (
    <div
      ref={rootRef}
      className={styles.signal}
      onPointerMove={move}
      onPointerLeave={reset}
      role="img"
      aria-label="A live call signal made from moving particles"
    >
      <div className={styles.particles} aria-hidden="true">
        {PARTICLES.map((particle, index) => (
          <span
            key={index}
            style={{
              "--x": `${particle.x}%`,
              "--y": `${particle.y}%`,
              "--delay": `${particle.delay}s`,
            } as React.CSSProperties}
          />
        ))}
      </div>
      <div className={styles.ring} data-ring="outer" aria-hidden="true" />
      <div className={styles.ring} data-ring="middle" aria-hidden="true" />
      <div className={styles.ring} data-ring="inner" aria-hidden="true" />
      <span className={styles.signalLabel} data-position="top" aria-hidden="true">Objection</span>
      <span className={styles.signalLabel} data-position="right" aria-hidden="true">Price</span>
      <span className={styles.signalLabel} data-position="left" aria-hidden="true">Silence</span>
      <div className={styles.orbStage}>
        <HeroOrb />
      </div>
      <div className={styles.caption} aria-hidden="true">
        <span>Live call signal</span>
        <span className={styles.moveHint}>Move to bend it</span>
      </div>
    </div>
  );
}
