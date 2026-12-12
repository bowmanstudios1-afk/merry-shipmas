"use client";

// F10: copies the page's own link. If the clipboard is blocked, shows the link to copy by hand.
import { useState } from "react";
import styles from "./scorecard.module.css";

export default function CopyLink() {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");

  async function copy() {
    const href = window.location.href;
    setUrl(href);
    try {
      await navigator.clipboard.writeText(href);
      setState("copied");
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("manual");
    }
  }

  return (
    <>
      <button type="button" className={styles.secondary} onClick={copy} aria-live="polite">
        {state === "copied" ? "Link copied" : "Copy link"}
      </button>
      {state === "manual" && (
        <input
          className={styles.manualLink}
          readOnly
          value={url}
          aria-label="Share link, copy it by hand"
          onFocus={(e) => e.currentTarget.select()}
          autoFocus
        />
      )}
    </>
  );
}
