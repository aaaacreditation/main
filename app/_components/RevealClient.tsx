"use client";

import { useEffect } from "react";

/**
 * Scroll-in fade for `.reveal` blocks (rules in globals.css).
 *
 * Dec 2026 fix — content was left blank in two ways:
 *  - The observer needed 12% of a block on screen. A block taller than the
 *    viewport ÷ 0.12 (a long case study or policy page on a phone, where the
 *    whole article is one `.ax-prose.reveal`) could never reach that, so it
 *    stayed invisible; shorter ones stayed blank until well into them. Any
 *    visible pixel now counts.
 *  - `.reveal` was hidden in plain CSS, so everything waited for JavaScript.
 *    Blocks are now visible until this effect arms the page (`html.rv-on`),
 *    and it first marks whatever is already on screen or scrolled past as
 *    shown, so only blocks still below the fold fade in.
 *
 * A MutationObserver picks up `.reveal` blocks that mount later (client-side
 * navigation, form state swaps, filtered lists), which the old per-pathname
 * scan missed.
 */
export default function RevealClient() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return; // content simply stays visible

    const root = document.documentElement;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      },
      // threshold 0: a ratio can't be met by a block taller than the viewport.
      { threshold: 0, rootMargin: "0px 0px -6% 0px" }
    );
    const watch = (el: Element) => {
      if (el.matches(".reveal:not(.in)")) io.observe(el);
      el.querySelectorAll(".reveal:not(.in)").forEach((c) => io.observe(c));
    };

    // Arm: on screen (or above it) stays as it is; below the fold gets hidden.
    const vh = window.innerHeight;
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => {
      if (el.getBoundingClientRect().top < vh) el.classList.add("in");
      else io.observe(el);
    });
    root.classList.add("rv-on");

    const mo = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (n.nodeType === Node.ELEMENT_NODE) watch(n as Element);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
      // Nothing may stay hidden once nothing is watching.
      root.classList.remove("rv-on");
    };
  }, []);
  return null;
}
