"use client";

// F9b: the caller's real loudness for the orb, from an AnalyserNode on the mic.
// Skipped on Safari and iPhone/iPad: a second mic capture there can mute the call's own mic.
// Returns a getter (0..1, or null when not measuring) so reading it never re-renders.
import { useCallback, useEffect, useRef } from "react";

function canDoubleCapture() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = /Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua);
  return !ios && !safari && !!navigator.mediaDevices?.getUserMedia;
}

export function useMicLevel(active: boolean) {
  const analyser = useRef<AnalyserNode | null>(null);
  const buf = useRef<Float32Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    if (!active || !canDoubleCapture()) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
      } catch {
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      ctx = new AudioContext();
      ctx.resume().catch(() => {});
      const node = ctx.createAnalyser();
      node.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(node);
      buf.current = new Float32Array(node.fftSize);
      analyser.current = node;
    })();
    return () => {
      cancelled = true;
      analyser.current = null;
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, [active]);

  return useCallback((): number | null => {
    const node = analyser.current;
    const data = buf.current;
    if (!node || !data) return null;
    node.getFloatTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    const rms = Math.sqrt(sum / data.length);
    return Math.min(1, Math.max(0, (rms - 0.012) * 9));
  }, []);
}
