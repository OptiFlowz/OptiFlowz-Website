"use client";

import { useEffect, useRef, useState } from "react";

type LetterSpring = {
  x: number;
  y: number;
  sx: number;
  sy: number;
  sk: number;
  vx: number;
  vy: number;
  vsx: number;
  vsy: number;
  vsk: number;
  released: boolean;
};

type JelloWordProps = {
  text: string;
  className?: string;
  isLoaded?: boolean;
};

export default function JelloWord({
  text,
  className = "",
  isLoaded = true,
}: JelloWordProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const hasPlayedEntranceRef = useRef(false);
  const hasInteractedRef = useRef(false);
  const triggerEntranceRef = useRef<(() => void) | null>(null);
  const [showHint, setShowHint] = useState(false);
  const letters = Array.from(text);
  const letterCount = letters.length;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const shouldAnimateEntrance = !reducedMotion.matches && !hasPlayedEntranceRef.current;

    const springs: LetterSpring[] = Array.from({ length: letterCount }, () => ({
      x: 0,
      y: shouldAnimateEntrance ? 16 : 0,
      sx: shouldAnimateEntrance ? 0.9 : 1,
      sy: shouldAnimateEntrance ? 1.16 : 1,
      sk: shouldAnimateEntrance ? -7 : 0,
      vx: 0,
      vy: 0,
      vsx: 0,
      vsy: 0,
      vsk: 0,
      released: !shouldAnimateEntrance,
    }));

    // Apply initial poised state while the hero is still fading in (opacity: 0),
    // so there is never a visible snap or pop.
    if (shouldAnimateEntrance) {
      for (let i = 0; i < springs.length; i++) {
        const el = letterRefs.current[i];
        const s = springs[i];
        if (el) {
          el.style.transform = `translate3d(0px, ${s.y}px, 0) skewX(${s.sk}deg) scale(${s.sx}, ${s.sy})`;
        }
      }
    }

    const pointer = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      lastX: 0,
      lastY: 0,
      hasLast: false,
    };

    let centers: Array<{ x: number; y: number }> = [];
    let raf = 0;
    let lastTime = 0;

    const measureCenters = () => {
      const rootRect = root.getBoundingClientRect();
      centers = letterRefs.current.map((el) => {
        if (!el) return { x: 0, y: 0 };
        const rect = el.getBoundingClientRect();
        return {
          x: rect.left - rootRect.left + rect.width / 2,
          y: rect.top - rootRect.top + rect.height / 2,
        };
      });
    };

    const startLoop = () => {
      if (!raf && !reducedMotion.matches) {
        lastTime = 0;
        raf = window.requestAnimationFrame(step);
      }
    };

    const step = (time: number) => {
      raf = 0;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.032) : 1 / 60;
      lastTime = time;

      // Decay pointer velocity smoothly between move events
      pointer.vx *= Math.pow(0.08, dt);
      pointer.vy *= Math.pow(0.08, dt);

      // Smooth elastic spring constants for buttery jello motion
      const stiffness = pointer.active ? 240 : 185;
      const damping = pointer.active ? 10.5 : 11.5;
      const radius = 84;
      let moving = pointer.active;

      for (let i = 0; i < springs.length; i++) {
        const s = springs[i];
        const el = letterRefs.current[i];
        if (!el) continue;

        if (!s.released) {
          moving = true;
          continue;
        }

        const c = centers[i];
        let tx = 0;
        let ty = 0;
        let tsx = 1;
        let tsy = 1;
        let tsk = 0;

        if (pointer.active && c) {
          const dx = pointer.x - c.x;
          const dy = pointer.y - c.y;
          const distSq = dx * dx + dy * dy;
          const influence = Math.exp(-distSq / (2 * radius * radius));

          if (influence > 0.004) {
            // Sticky magnetic pull toward the cursor
            tx = Math.max(-14, Math.min(14, dx * 0.28)) * influence;
            ty = Math.max(-16, Math.min(16, dy * 0.34)) * influence - 5 * influence;

            // Volume-preserving elastic stretch + directional shear
            const stretchFromVelX = Math.max(-0.22, Math.min(0.22, Math.abs(pointer.vx) * 0.012));
            const stretchFromPullY = Math.max(-0.18, Math.min(0.24, -dy * 0.0045));
            tsy = 1 + (0.16 + stretchFromPullY - stretchFromVelX * 0.45) * influence;
            tsx = 1 + (-0.06 + stretchFromVelX - stretchFromPullY * 0.35) * influence;
            tsk = Math.max(-16, Math.min(16, (dx * 0.14 + pointer.vx * 0.42) * influence));
          }
        }

        // Integrate spring physics
        s.vx += ((tx - s.x) * stiffness - s.vx * damping) * dt;
        s.vy += ((ty - s.y) * stiffness - s.vy * damping) * dt;
        s.vsx += ((tsx - s.sx) * (stiffness * 1.1) - s.vsx * (damping * 0.9)) * dt;
        s.vsy += ((tsy - s.sy) * (stiffness * 1.1) - s.vsy * (damping * 0.9)) * dt;
        s.vsk += ((tsk - s.sk) * stiffness - s.vsk * (damping * 0.92)) * dt;

        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.sx += s.vsx * dt;
        s.sy += s.vsy * dt;
        s.sk += s.vsk * dt;

        const isSettled =
          Math.abs(s.x) < 0.03 &&
          Math.abs(s.y) < 0.03 &&
          Math.abs(s.sx - 1) < 0.0015 &&
          Math.abs(s.sy - 1) < 0.0015 &&
          Math.abs(s.sk) < 0.03 &&
          Math.abs(s.vx) < 0.08 &&
          Math.abs(s.vy) < 0.08 &&
          Math.abs(s.vsx) < 0.005 &&
          Math.abs(s.vsy) < 0.005 &&
          Math.abs(s.vsk) < 0.08;

        if (!isSettled) {
          moving = true;
          el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) skewX(${s.sk.toFixed(2)}deg) scale(${s.sx.toFixed(4)}, ${s.sy.toFixed(4)})`;
        } else if (!pointer.active) {
          s.x = 0;
          s.y = 0;
          s.sx = 1;
          s.sy = 1;
          s.sk = 0;
          s.vx = s.vy = s.vsx = s.vsy = s.vsk = 0;
          el.style.transform = "";
        }
      }

      if (moving) {
        raf = window.requestAnimationFrame(step);
      } else {
        lastTime = 0;
      }
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (reducedMotion.matches || event.pointerType === "touch") return;
      hasInteractedRef.current = true;
      setShowHint(false);
      for (const s of springs) s.released = true;
      measureCenters();
      const rect = root.getBoundingClientRect();
      pointer.active = true;
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.lastX = pointer.x;
      pointer.lastY = pointer.y;
      pointer.hasLast = true;
      pointer.vx = 0;
      pointer.vy = 0;
      root.classList.add("is-hovered");
      startLoop();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (reducedMotion.matches || event.pointerType === "touch") return;
      if (!centers.length) measureCenters();
      const rect = root.getBoundingClientRect();
      const nextX = event.clientX - rect.left;
      const nextY = event.clientY - rect.top;
      if (pointer.hasLast) {
        pointer.vx = Math.max(-36, Math.min(36, nextX - pointer.lastX));
        pointer.vy = Math.max(-36, Math.min(36, nextY - pointer.lastY));
      }
      pointer.x = nextX;
      pointer.y = nextY;
      pointer.lastX = nextX;
      pointer.lastY = nextY;
      pointer.hasLast = true;
      pointer.active = true;
      startLoop();
    };

    const onPointerLeave = () => {
      if (!pointer.active) return;
      pointer.active = false;
      pointer.hasLast = false;
      root.classList.remove("is-hovered");
      for (const s of springs) {
        s.vsx += (1 - s.sx) * 3.2;
        s.vsy += (1 - s.sy) * 3.2;
      }
      startLoop();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (reducedMotion.matches || event.pointerType !== "touch") return;
      measureCenters();
      for (let i = 0; i < springs.length; i++) {
        springs[i].released = true;
        springs[i].vsy += 4.5 + (i % 2 === 0 ? 1.2 : -0.8);
        springs[i].vsx -= 2.6;
        springs[i].vy -= 75;
      }
      startLoop();
    };

    const onResize = () => {
      centers = [];
    };

    const entranceTimers: Array<ReturnType<typeof setTimeout>> = [];
    const nudgeTimers: Array<ReturnType<typeof setTimeout>> = [];
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

    const scheduleNudge = (delayMs: number) => {
      const waitTimer = setTimeout(() => {
        if (hasInteractedRef.current || reducedMotion.matches || !finePointer.matches) return;
        if (document.hidden || pointer.active) {
          scheduleNudge(4000);
          return;
        }

        // Gentle, playful wiggle across the word + brief "hover me!" whisper
        setShowHint(true);
        for (let i = 0; i < springs.length; i++) {
          const waveTimer = setTimeout(() => {
            if (pointer.active || reducedMotion.matches) return;
            const s = springs[i];
            s.released = true;
            s.vy -= 34;
            s.vsy += 1.6;
            s.vsx -= 1.05;
            s.vsk += i % 2 === 0 ? 5 : -4;
            startLoop();
          }, i * 34);
          nudgeTimers.push(waveTimer);
        }

        const hideTimer = setTimeout(() => {
          setShowHint(false);
          if (!hasInteractedRef.current) {
            scheduleNudge(6800);
          }
        }, 2600);
        nudgeTimers.push(hideTimer);
      }, delayMs);
      nudgeTimers.push(waitTimer);
    };

    triggerEntranceRef.current = () => {
      if (reducedMotion.matches) {
        for (const s of springs) {
          s.released = true;
          s.y = 0;
          s.sx = 1;
          s.sy = 1;
          s.sk = 0;
        }
        return;
      }

      // Release each letter immediately in a tight 26ms left-to-right wave
      // right as the hero fades in — zero teleport, pure spring settle.
      for (let i = 0; i < springs.length; i++) {
        const releaseLetter = () => {
          const s = springs[i];
          s.released = true;
          s.vy = -85;
          s.vsy = -2.2;
          s.vsx = 1.6;
          startLoop();
        };

        if (i === 0) {
          releaseLetter();
        } else {
          entranceTimers.push(setTimeout(releaseLetter, i * 26));
        }
      }

      if (finePointer.matches) {
        scheduleNudge(2400);
      }
    };

    root.addEventListener("pointerenter", onPointerEnter);
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      triggerEntranceRef.current = null;
      entranceTimers.forEach(clearTimeout);
      nudgeTimers.forEach(clearTimeout);
      if (raf) window.cancelAnimationFrame(raf);
      root.removeEventListener("pointerenter", onPointerEnter);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
    };
  }, [letterCount]);

  useEffect(() => {
    if (!isLoaded || hasPlayedEntranceRef.current) return;
    hasPlayedEntranceRef.current = true;
    triggerEntranceRef.current?.();
  }, [isLoaded]);

  const count = Math.max(1, letters.length - 1);

  return (
    <span ref={rootRef} className={`jello-word ${className}`.trim()}>
      <span className="visually-hidden">{text}</span>
      <span className="jello-letters" aria-hidden="true">
        {letters.map((char, index) => (
          <span
            key={`${char}-${index}`}
            ref={(el) => {
              letterRefs.current[index] = el;
            }}
            className="jello-letter"
            style={
              {
                "--jello-pos": `${((index / count) * 100).toFixed(2)}%`,
                "--jello-count": letters.length,
              } as React.CSSProperties
            }
          >
            {char === " " ? "\u00A0" : char}
          </span>
        ))}
      </span>
      <span
        className={`jello-hint${showHint ? " is-visible" : ""}`}
        aria-hidden="true"
      >
        <svg className="jello-hint-arrow" viewBox="0 0 42 26" fill="none">
          <path
            className="jello-hint-stem"
            d="M39 5C29 4 17 9 6 22"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            pathLength={1}
          />
          <path
            className="jello-hint-head"
            d="M5.5 14.5L5.2 22.6L13.2 21.4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
          />
        </svg>
        <span className="jello-hint-label">hover me!</span>
      </span>
    </span>
  );
}
