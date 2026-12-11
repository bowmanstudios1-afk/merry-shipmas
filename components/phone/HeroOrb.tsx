"use client";

// F9b: landing hero. The dot-field assembles into the call orb, then previews a call:
// the caller's turn (orb tightens) and the owner's turn (orb swells), with a mono caption.
// Pauses off-screen like the call screen's orb; reduced motion shows one still sphere.
import { useEffect, useState } from "react";
import type { Speaking } from "@/lib/call-hooks";
import Orb, { type OrbMode } from "./Orb";
import styles from "./hero.module.css";

const SCRIPT: { s: Speaking; ms: number; caption: string }[] = [
  { s: { caller: false, persona: false }, ms: 1200, caption: "Dave picks up" },
  { s: { caller: true, persona: false }, ms: 2400, caption: "You pitch" },
  { s: { caller: false, persona: false }, ms: 700, caption: "..." },
  { s: { caller: false, persona: true }, ms: 2600, caption: "Dave pushes back" },
  { s: { caller: false, persona: false }, ms: 900, caption: "..." },
];

export default function HeroOrb() {
  const [mode, setMode] = useState<OrbMode>("scatter");
  const [step, setStep] = useState(-1);

  useEffect(() => {
    // Reduced motion: one still sphere, no scripted turns.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(
      () => {
        setMode("sphere");
        if (!still) setStep(0);
      },
      still ? 0 : 700,
    );
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (step < 0) return;
    const id = setTimeout(() => setStep((step + 1) % SCRIPT.length), SCRIPT[step].ms);
    return () => clearTimeout(id);
  }, [step]);

  const now = step < 0 ? null : SCRIPT[step];
  return (
    <figure className={styles.hero}>
      <Orb mode={mode} speaking={now?.s ?? { caller: false, persona: false }} className={styles.orb} />
      <figcaption className={styles.caption} aria-hidden="true">
        <span>{now ? now.caption : "Ringing"}</span>
        <span className={styles.dim}>Preview</span>
      </figcaption>
    </figure>
  );
}
