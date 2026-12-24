"use client";

import { useEffect } from "react";

const STAGGER_MS = 55;
const MAX_STAGGER = 8;

/**
 * محرّك الحركة للموقع كله (الأنماط في globals.css):
 * - [data-reveal]: عنصر أسفل الشاشة يظهر بنعومة عند الوصول إليه. المحتوى ظاهر أصلاً دون JavaScript.
 * - [data-ambient]: حركة مستمرة تتوقف حين تخرج من الشاشة، توفيراً للبطارية.
 */
export function MotionObserver() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const reveal = new IntersectionObserver((entries) => {
      let i = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        const el = target as HTMLElement;
        el.style.animationDelay = `${Math.min(i++, MAX_STAGGER) * STAGGER_MS}ms`;
        el.dataset.rv = "in";
        reveal.unobserve(el);
      }
    }, { rootMargin: "0px 0px -5% 0px" });

    const ambient = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute("data-paused", !isIntersecting);
    }, { rootMargin: "80px" });

    const scan = (root: ParentNode) => {
      const fold = window.innerHeight * 0.95;
      const fresh = [...root.querySelectorAll<HTMLElement>("[data-reveal]:not([data-rv])")];
      // القراءة كلها قبل الكتابة، لتفادي إعادة حساب التخطيط مع كل عنصر
      const below = fresh.map((el) => el.getBoundingClientRect().top > fold);
      fresh.forEach((el, i) => {
        el.dataset.rv = below[i] ? "wait" : "done";
        if (below[i]) reveal.observe(el);
      });
      root.querySelectorAll("[data-ambient]").forEach((el) => ambient.observe(el));
    };

    const onEnd = (e: AnimationEvent) => {
      if (e.animationName !== "reveal-in") return;
      const el = e.target as HTMLElement;
      el.dataset.rv = "done";
      el.style.animationDelay = "";
    };

    // صورة الصفحة القديمة تُرسم أثناء الانتقال من أعلاها؛ نزيحها بمقدار التمرير كي لا تقفز
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      document.documentElement.style.setProperty("--page-scroll", link ? `${-window.scrollY}px` : "0px");
    };

    scan(document);
    const mutations = new MutationObserver((records) => {
      const removed = records.flatMap((r) => [...r.removedNodes]).filter((n): n is HTMLElement => n instanceof HTMLElement);
      for (const n of removed) {
        if (n.isConnected) continue;
        n.querySelectorAll("[data-ambient]").forEach((el) => ambient.unobserve(el));
        n.querySelectorAll("[data-rv=wait]").forEach((el) => reveal.unobserve(el));
      }
      if (records.some((r) => r.addedNodes.length)) scan(document);
    });
    mutations.observe(document.getElementById("main") ?? document.body, { childList: true, subtree: true });
    document.addEventListener("animationend", onEnd);
    document.addEventListener("click", onClick, true);

    return () => {
      reveal.disconnect();
      ambient.disconnect();
      mutations.disconnect();
      document.removeEventListener("animationend", onEnd);
      document.removeEventListener("click", onClick, true);
      document.querySelectorAll<HTMLElement>("[data-rv]").forEach((el) => delete el.dataset.rv);
    };
  }, []);

  return null;
}
