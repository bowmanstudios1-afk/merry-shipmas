"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Orb from "@/components/phone/Orb";
import styles from "./scroll-story.module.css";

const CHAPTERS = [
  {
    label: "You speak",
    title: "Pitch without a script.",
    text: "The call listens to your real words. Ramble, pause or cave on price and the coach catches it.",
  },
  {
    label: "They react",
    title: "The owner pushes back.",
    text: "Each owner interrupts, objects and changes direction. You must respond to what they actually say.",
  },
  {
    label: "You improve",
    title: "See the exact moment it went wrong.",
    text: "Your scorecard quotes your words, shows the response they caused and gives you a stronger line.",
  },
];

export default function ScrollStory() {
  const [active, setActive] = useState(0);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const centre = window.innerHeight / 2;
      let nearest = 0;
      let distance = Number.POSITIVE_INFINITY;
      chapterRefs.current.forEach((node, index) => {
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const next = Math.abs(rect.top + rect.height / 2 - centre);
        if (next < distance) {
          distance = next;
          nearest = index;
        }
      });
      setActive(nearest);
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

  const speaking = {
    caller: active === 0,
    persona: active === 1,
  };

  return (
    <div className={styles.story}>
      <div className={styles.visual}>
        <div className={styles.visualTop}>
          <span>Live practice</span>
          <span>0{active + 1} / 03</span>
        </div>
        <div className={styles.orbWrap} data-hidden={active === 2}>
          <Orb mode="sphere" speaking={speaking} className={styles.orb} />
          <p className={styles.speaker}>{active === 0 ? "You are speaking" : "The owner is speaking"}</p>
        </div>
        <div className={styles.scorePreview} data-visible={active === 2} aria-hidden={active !== 2}>
          <div className={styles.scoreTop}>
            <span>Your score</span>
            <strong>20</strong>
          </div>
          <div className={styles.turningPoint}>
            <span>Lost them at 0:41</span>
            <p>“I could probably knock twenty percent off.”</p>
          </div>
          <div className={styles.rewrite}>
            <span>Try this instead</span>
            <p>“Before price, can I show you where this saves your team time?”</p>
          </div>
          <Link href="/s/demo-discount-cave" tabIndex={active === 2 ? 0 : -1}>See the full scorecard</Link>
        </div>
      </div>

      <ol className={styles.chapters}>
        {CHAPTERS.map((chapter, index) => (
          <li
            key={chapter.label}
            ref={(node) => {
              chapterRefs.current[index] = node;
            }}
            className={styles.chapter}
            data-active={active === index}
          >
            <span className={styles.chapterLabel}>0{index + 1} · {chapter.label}</span>
            <h3>{chapter.title}</h3>
            <p>{chapter.text}</p>
            {index === 2 ? <Link className={styles.chapterLink} href="/s/demo-discount-cave">See a real scorecard</Link> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
