"use client";

import { useEffect, useRef } from "react";

export default function Background() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    const syncPlayback = () => {
      if (reducedMotion.matches) {
        video.pause();
        return;
      }

      if (!video.getAttribute("src")) {
        video.setAttribute("src", "/homeBg.mp4");
        video.load();
      }
      video.play().catch(() => {});
    };

    const startPlayback = () => {
      if (reducedMotion.matches) return;
      syncPlayback();
    };

    let idleHandle: number | null = null;
    let timerHandle: ReturnType<typeof setTimeout> | null = null;

    if ("requestIdleCallback" in window) {
      idleHandle = window.requestIdleCallback(startPlayback, { timeout: 500 });
    } else {
      timerHandle = setTimeout(startPlayback, 150);
    }

    const onTouchStart = () => startPlayback();
    window.addEventListener("touchstart", onTouchStart, { once: true, passive: true });
    reducedMotion.addEventListener("change", syncPlayback);

    return () => {
      if (idleHandle !== null && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleHandle);
      }
      if (timerHandle !== null) clearTimeout(timerHandle);
      window.removeEventListener("touchstart", onTouchStart);
      reducedMotion.removeEventListener("change", syncPlayback);
    };
  }, []);

  return (
    <div className="background" aria-hidden="true">
      <span className="topShadow" />
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
      />
      <span className="bottomShadow" />
    </div>
  );
}
