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

    const update = () => {
      rafRef.current = null;

      if (reducedMotion.matches) {
        arrow.style.transform = "translateX(0px)";
        return;
      }

      const rawProgress = getProgress();

      // Capture where progress starts on first frame
      if (initialProgress.current === null) {
        initialProgress.current = rawProgress;
      }

      // Normalize so it starts from 0
      const range = 1 - initialProgress.current;
      const progress =
        range > 0
          ? Math.min(
              Math.max((rawProgress - initialProgress.current) / range, 0),
              1
            )
          : 0;

      const maxOffset = 200;
      const offset = progress * maxOffset;
      const translateX = direction === "left" ? -offset : offset;

      arrow.style.transform = `translateX(${translateX}px)`;
    };

    const onScroll = () => {
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    reducedMotion.addEventListener("change", update);
    update();

    return () => {
      window.removeEventListener("scroll", onScroll);
      reducedMotion.removeEventListener("change", update);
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
