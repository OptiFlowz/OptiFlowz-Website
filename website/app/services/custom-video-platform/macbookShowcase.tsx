"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import PlaybackIcon from "../../components/playbackIcon";
import type { MacbookSceneControls } from "./macbookScene";
import styles from "./macbookShowcase.module.css";

type Props = {
  heroRef: RefObject<HTMLElement | null>;
  revealAllowed: boolean;
};
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };

function loadDemo(video: HTMLVideoElement) {
  if (!video.getAttribute("src")) video.src = "/video-platform/platform-tour.mp4";
}

export default function MacbookShowcase({ heroRef, revealAllowed }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const poweredByRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sceneRef = useRef<MacbookSceneControls | null>(null);
  const progressRef = useRef(0);
  const exitProgressRef = useRef(0);
  const userPaused = useRef(false);
  const userPlayed = useRef(false);
  const revealAllowedRef = useRef(revealAllowed);
  const syncPlaybackRef = useRef<(() => void) | null>(null);
  const [canPreviewEntry, setCanPreviewEntry] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    revealAllowedRef.current = revealAllowed;
    syncPlaybackRef.current?.();
  }, [revealAllowed]);

  useEffect(() => {
    const hero = heroRef.current;
    const stage = stageRef.current;
    const sticky = stage?.closest<HTMLElement>(".video-platform-sticky");
    const copy = hero?.querySelector<HTMLElement>(".video-platform-hero-copy");
    if (!hero || !stage || !sticky || !copy) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)");
    const isCompact = window.matchMedia("(max-width: 1024px)");
    let frame = 0;
    let lastTime = 0;
    let targetPhase = 0;
    let phase = progressRef.current + exitProgressRef.current;
    let initialized = false;
    let enteredAtStart = false;
    let heroDocTop = 0;
    let copyDocBottom = 0;
    let stickyTop = 96;
    let stickyMargin = 0;
    let entryRange = 1;
    let holdRange = 0;
    let closeRange = 1;
    let heroInView = true;
    let isTouching = false;
    let keepAliveUntil = 0;
    let lastScrollY = window.scrollY;
    let lastScrollChangeAt = 0;
    let lastBrandOpacity = "";
    let lastViewportWidth = window.innerWidth;
    // Compute progress directly from cached document positions + window.scrollY
    // so every scroll VSync tick runs with zero layout reads / reflows on iOS Safari.
    const readPhase = () => {
      if (motion.matches) return 0;
      const scrollY = window.scrollY;
      const heroTop = heroDocTop - scrollY;
      const copyBottom = copyDocBottom - scrollY;
      const progress = clamp(-heroTop / entryRange);
      const exit = hasFailed
        ? 0
        : clamp((stickyTop - copyBottom - stickyMargin - holdRange) / closeRange);
      return progress + exit;
    };
    function paint(immediate = false) {
      const reveal = motion.matches ? 1 : ease(progressRef.current);
      const closing = motion.matches || hasFailed ? 0 : exitProgressRef.current;
      sceneRef.current?.setScrollProgress(
        reveal,
        motion.matches ? 0 : ease(exitProgressRef.current),
        immediate,
      );
      const brand = poweredByRef.current;
      if (brand) {
        // Its position stays anchored behind the open display inside the frame.
        // Only the lid moves away to uncover it; the mark never slides below it.
        const nextOpacity = String(ease((closing - 0.15) / 0.65));
        if (nextOpacity !== lastBrandOpacity) {
          lastBrandOpacity = nextOpacity;
          brand.style.opacity = nextOpacity;
        }
      }
    }
    function animate(time: number) {
      frame = 0;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = time;
      if (heroInView) {
        const currentScrollY = window.scrollY;
        if (currentScrollY !== lastScrollY) {
          lastScrollY = currentScrollY;
          lastScrollChangeAt = time;
        }
        targetPhase = readPhase();
      }
      const response = isCompact.matches ? 18 : 14;
      phase += (targetPhase - phase) * (1 - Math.exp(-response * dt));
      if (Math.abs(targetPhase - phase) < 0.0002) phase = targetPhase;
      progressRef.current = clamp(phase);
      exitProgressRef.current = clamp(phase - 1);
      paint(true);
      const scrollStillActive =
        isTouching || time - lastScrollChangeAt < 180 || time < keepAliveUntil;
      if (phase !== targetPhase || (isCompact.matches && heroInView && scrollStillActive)) {
        frame = requestAnimationFrame(animate);
      } else {
        lastTime = 0;
      }
    }
    function bumpMobileLoop(durationMs = 900) {
      if (isCompact.matches && heroInView) {
        keepAliveUntil = Math.max(keepAliveUntil, performance.now() + durationMs);
      }
      if (!frame) frame = requestAnimationFrame(animate);
    }
    function syncScroll() {
      targetPhase = readPhase();
      lastScrollY = window.scrollY;
      lastScrollChangeAt = performance.now();
      bumpMobileLoop(900);
    }
    function onTouchStart() {
      isTouching = true;
      bumpMobileLoop(1200);
    }
    function onTouchMove() {
      isTouching = true;
      bumpMobileLoop(1200);
    }
    function onTouchEnd() {
      isTouching = false;
      // Keep polling at VSync through iOS inertial momentum deceleration.
      bumpMobileLoop(1200);
    }
    function handleWindowResize() {
      // Ignore mobile Safari URL-bar height shifts while actively swiping.
      if (isCompact.matches && isTouching && window.innerWidth === lastViewportWidth) {
        return;
      }
      lastViewportWidth = window.innerWidth;
      resetProgress();
    }
    function resetProgress() {
      const scrollY = window.scrollY;
      const heroRect = hero!.getBoundingClientRect();
      const copyRect = copy!.getBoundingClientRect();
      heroDocTop = heroRect.top + scrollY;
      copyDocBottom = copyRect.bottom + scrollY;
      stickyTop = Number.parseFloat(getComputedStyle(sticky!).top) || 0;
      stickyMargin = Number.parseFloat(getComputedStyle(sticky!).marginTop) || 0;
      const frameStart = copyRect.bottom - heroRect.top + stickyMargin;
      entryRange = Math.max(1, frameStart - stickyTop);
      holdRange = Math.min(140, window.innerHeight * 0.16, stage!.clientHeight * 0.3);
      closeRange = Math.max(1, Math.min(window.innerHeight * 0.5, stage!.clientHeight * 0.72));
      const sceneHeight = `${frameStart + sticky!.clientHeight + (motion.matches || hasFailed ? 0 : holdRange + closeRange)}px`;
      if (hero!.style.getPropertyValue("--macbook-scene-height") !== sceneHeight) {
        hero!.style.setProperty("--macbook-scene-height", sceneHeight);
      }
      targetPhase = readPhase();
      if (!initialized) enteredAtStart = targetPhase === 0;
      // The desktop still uses the height-limited camera fit of this exact render.
      // Narrower stages and restored scroll positions need the live camera.
      setCanPreviewEntry(enteredAtStart && !motion.matches && !isCompact.matches &&
        stage!.clientWidth / stage!.clientHeight >= 2352 / 1280);
      if (!initialized || motion.matches) {
        phase = targetPhase;
        progressRef.current = clamp(phase);
        exitProgressRef.current = clamp(phase - 1);
        initialized = true;
        paint(false);
      } else {
        // Mobile browser chrome can emit resize events during a swipe. Update
        // the destination without snapping the displayed pose to it.
        syncScroll();
      }
    }
    const heroObserver = new IntersectionObserver(([entry]) => {
      heroInView = entry.isIntersecting;
      if (heroInView && isCompact.matches) bumpMobileLoop(400);
    }, { threshold: 0 });
    heroObserver.observe(hero);
    const resize = new ResizeObserver(() => {
      if (isCompact.matches && isTouching) return;
      resetProgress();
    });
    resize.observe(hero);
    resize.observe(sticky);
    resize.observe(copy);
    window.addEventListener("scroll", syncScroll, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("resize", handleWindowResize);
    motion.addEventListener("change", resetProgress);
    resetProgress();
    return () => {
      cancelAnimationFrame(frame);
      heroObserver.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", syncScroll);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("resize", handleWindowResize);
      motion.removeEventListener("change", resetProgress);
      hero.style.removeProperty("--macbook-scene-height");
    };
  }, [heroRef, hasFailed]);

  useEffect(() => {
    const stage = stageRef.current;
    const video = videoRef.current;
    if (!stage || !video) return;
    let disposed = false;
    let inView = false;
    let canPresent = false;
    let sceneReady = false;
    const isCompact = window.matchMedia("(max-width: 1024px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    video.muted = true;
    const syncPlayback = () => {
      if (canPresent && revealAllowedRef.current && inView && !document.hidden && !userPaused.current && (!reducedMotion.matches || userPlayed.current)) {
        void video.play().catch(() => { /* The play button remains available if autoplay is blocked. */ });
      } else video.pause();
    };
    const syncVideoSource = () => {
      // Keep mobile/tablet strictly on the crisp static display poster so WebGL
      // renders at locked 60/120fps without 4.8 MB video-texture decode overhead.
      canPresent = !isCompact.matches || !sceneReady;
      if (canPresent) {
        loadDemo(video);
      } else {
        video.pause();
      }
      syncPlayback();
    };
    syncPlaybackRef.current = syncPlayback;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", syncPlayback);
    reducedMotion.addEventListener("change", syncPlayback);
    isCompact.addEventListener("change", syncVideoSource);
    const playbackObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.05 });
    playbackObserver.observe(stage);
    const syncPose = () => {
      const staticView = window.matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)").matches;
      sceneRef.current?.setScrollProgress(
        staticView ? 1 : ease(progressRef.current),
        staticView ? 0 : ease(exitProgressRef.current),
      );
    };
    const onReady = (ready: boolean) => {
      if (disposed) return;
      sceneReady = ready;
      setIsReady(ready);
      setHasFailed(!ready);
      syncVideoSource();
      syncPose();
    };
    import("./macbookScene")
      .then(({ mountMacbookScene }) => {
        if (disposed) return;
        sceneRef.current = mountMacbookScene(stage, video, onReady);
        syncPose();
      })
      .catch(() => onReady(false));
    return () => {
      disposed = true;
      isCompact.removeEventListener("change", syncVideoSource);
      syncPlaybackRef.current = null;
      playbackObserver.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      reducedMotion.removeEventListener("change", syncPlayback);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.pause();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  function toggleVideo() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      loadDemo(video);
      userPlayed.current = true;
      userPaused.current = false;
      void video.play().catch(() => {});
    } else {
      userPaused.current = true;
      video.pause();
    }
  }

  const previewEntry = canPreviewEntry && !isReady && !hasFailed;

  return (
    <div className={`${styles.showcase} ${isReady ? styles.ready : ""} ${hasFailed ? styles.failed : ""} ${revealAllowed && (previewEntry || isReady || hasFailed) ? styles.revealed : ""}`}>
      <div className={styles.deviceFrame}>
        <div ref={poweredByRef} className={styles.poweredBy} aria-hidden="true">
          <Image src="/video-platform/powered-by-optiflowz.fa79794a.svg" width={1934} height={141}
            alt="Powered by the OptiFlowz Video Platform" loading="eager" />
        </div>
        <div ref={stageRef} className={`${styles.stage} ${previewEntry ? styles.entryPreview : ""}`} role="img" aria-hidden={hasFailed}
          aria-label="A 14-inch Space Black MacBook Pro displaying the OptiFlowz platform. Scroll to rotate it toward you, then close the lid as it leaves the screen." />
        <video ref={videoRef} className={styles.videoSource}
          poster="/video-platform/platform-tour-poster.webp" muted loop playsInline preload="metadata"
          aria-hidden={!hasFailed} aria-label="OptiFlowz video platform demonstration" />
      </div>
      <div className={styles.bottomBar}>
        <button className="button white" type="button" onClick={toggleVideo} aria-label={isPlaying ? "Pause platform demo" : "Play platform demo"}>
          <PlaybackIcon playing={isPlaying} />
          {isPlaying ? "Pause demo" : "Play demo"}
        </button>
      </div>
    </div>
  );
}
