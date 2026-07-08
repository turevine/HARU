"use client";

import { useEffect, useState } from "react";

/** 실시간 시계 — intervalMs 주기로 갱신 */
export function useNow(intervalMs = 10_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** persist된 스토어와 SSR 마크업의 hydration mismatch 방지용 마운트 게이트 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/** 0 → target 카운트업 (ease-out cubic, 650ms). reduced-motion 시 즉시. */
export function useCountUp(target: number, startDelayMs = 0): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (target === 0) { setN(0); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(target); return; }
    let raf = 0;
    const dur = 650;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      const frame = (now: number) => {
        const p = Math.min(1, (now - start) / dur);
        setN(Math.round((1 - Math.pow(1 - p, 3)) * target));
        if (p < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }, startDelayMs);
    return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  }, [target, startDelayMs]);
  return n;
}
