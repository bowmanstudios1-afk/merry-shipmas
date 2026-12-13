"use client";

// F10: what to do after a call. "Call <name> again" (a fresh call, one of today's 3) and
// "Try another caller" (back to the menu's callers). Out of calls today: says so instead.
import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { PersonaDisplay } from "@/lib/personas";
import { CALLS_PER_DAY, callsToday, type CallsToday } from "./dailyCalls";

type Props = {
  persona: PersonaDisplay;
  /** Class names, so the call screen and the scorecard each keep their own button look. */
  primary: string;
  secondary: string;
  note: string;
};

const noSubscribe = () => () => {};

export default function NextCall({ persona, primary, secondary, note }: Props) {
  // Read from this browser's storage after hydration; the server render shows the plain buttons.
  const raw = useSyncExternalStore(
    noSubscribe,
    () => JSON.stringify(callsToday()),
    () => "",
  );
  const today = raw ? (JSON.parse(raw) as CallsToday) : null;
  const out = today !== null && today.left === 0;

  return (
    <>
      {out ? (
        <p className={note} role="status">
          {today.blocked === "site"
            ? "Today's practice calls are all used up. Come back tomorrow for another go."
            : `You've used your ${CALLS_PER_DAY} calls today. Come back tomorrow to call ${persona.name} again.`}
        </p>
      ) : (
        <>
          {/* A full page load, so every call starts from a clean ringing screen. */}
          <a href={`/call/${persona.id}`} className={primary}>
            Call {persona.name} again
          </a>
          {today && (
            <p className={note}>
              {today.left} of {CALLS_PER_DAY} calls left today
            </p>
          )}
        </>
      )}
      <Link href="/#callers" className={secondary}>
        Try another caller
      </Link>
    </>
  );
}
