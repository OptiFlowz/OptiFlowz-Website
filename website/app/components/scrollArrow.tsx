"use client";

import { useEffect, useRef } from "react";
import { ArrowSVG } from "../constants";

export default function ScrollArrow({
  direction,
}: {
  direction: "left" | "right";
}) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);
  const initialProgress = useRef<number | null>(null);
  const targetOffsetRef = useRef(0);
  const currentOffsetRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const arrow = arrowRef.current;
    if (!wrapper || !arrow) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const getProgress = () => {
      const rect = wrapper.getBoundingClientRect();
      const vh = window.innerHeight;
      return Math.min(Math.max((vh - rect.top) / (vh + rect.height), 0), 1);
    };

    const applyOffset = (offset: number) => {
      const translateX = direction === "left" ? -offset : offset;
      arrow.style.transform = `translateX(${translateX.toFixed(2)}px)`;
      // Align the lit dash trail right behind the center of the 36px arrow circle.
      const centerLead = direction === "left" ? 5 : 12;
      const trail = Math.max(0, offset - centerLead);
      wrapper.style.setProperty("--arrow-trail", `${trail.toFixed(1)}px`);
    };

    const computeTargetOffset = () => {
      if (reducedMotion.matches) return 0;

      const rawProgress = getProgress();
      if (initialProgress.current === null) {
        initialProgress.current = rawProgress;
      }

      const range = 1 - initialProgress.current;
      const progress =
        range > 0
          ? Math.min(
              Math.max((rawProgress - initialProgress.current) / range, 0),
              1
            )
          : 0;

      const maxOffset = 200;
      return progress * maxOffset;
    };

    const tick = () => {
      rafRef.current = null;

      if (reducedMotion.matches) {
        currentOffsetRef.current = 0;
        targetOffsetRef.current = 0;
        applyOffset(0);
        return;
      }

      const diff = targetOffsetRef.current - currentOffsetRef.current;
      if (Math.abs(diff) < 0.15) {
        currentOffsetRef.current = targetOffsetRef.current;
        applyOffset(currentOffsetRef.current);
        return;
      }

      currentOffsetRef.current += diff * 0.18;
      applyOffset(currentOffsetRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      targetOffsetRef.current = computeTargetOffset();
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    reducedMotion.addEventListener("change", onScroll);

    const initial = computeTargetOffset();
    targetOffsetRef.current = initial;
    currentOffsetRef.current = initial;
    applyOffset(initial);

    return () => {
      window.removeEventListener("scroll", onScroll);
      reducedMotion.removeEventListener("change", onScroll);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [direction]);

  return (
    <span className="line-wrapper" ref={wrapperRef} aria-hidden="true">
      <span className="line"></span>
      <span className="arrow" ref={arrowRef}>
        {ArrowSVG}
      </span>
    </span>
  );
}
