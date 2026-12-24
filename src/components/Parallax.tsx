"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** يحرّك العناصر ذات data-depth (بالبكسل) قليلاً مع مؤشر الفأرة. لا يعمل على اللمس ولا مع تقليل الحركة. */
export function Parallax({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const layers = [...root.querySelectorAll<HTMLElement>("[data-depth]")].map((el) => ({ el, depth: Number(el.dataset.depth) }));
    let frame = 0;
    let last = 0;
    let x = 0, y = 0, targetX = 0, targetY = 0;

    const tick = (now: number) => {
      // تنعيم مستقل عن معدل الإطارات: السرعة نفسها على 60 و120 هرتز
      const k = 1 - Math.exp(-(last ? Math.min(now - last, 50) : 16) / 110);
      last = now;
      x += (targetX - x) * k;
      y += (targetY - y) * k;
      const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.002;
      for (const { el, depth } of layers) el.style.transform = `translate3d(${x * depth}px, ${y * depth}px, 0)`;
      frame = moving ? requestAnimationFrame(tick) : 0;
      if (!moving) last = 0;
    };
    const start = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      targetX = ((e.clientX - r.left) / r.width) * 2 - 1;
      targetY = ((e.clientY - r.top) / r.height) * 2 - 1;
      start();
    };
    const onLeave = () => { targetX = targetY = 0; start(); };

    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}
