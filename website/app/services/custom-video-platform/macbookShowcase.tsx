"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import PlaybackIcon from "../../components/playbackIcon";
import type { MacbookSceneControls } from "./macbookScene";
import { mountMacbookVideo } from "./macbookVideo";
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
    const responsiveVideo = window.matchMedia("(max-width: 1024px)");
    let frame = 0;
    let lastTime = 0;
    let targetPhase = 0;
    let phase = progressRef.current + exitProgressRef.current;
    let initialized = false;
    let enteredAtStart = false;
    let stickyTop = 96;
    let stickyMargin = 0;
    let entryRange = 1;
    let holdRange = 0;
    let closeRange = 1;
    let heroInView = true;
    let isTouching = false;
    let keepAliveUntil = 0;
    let lastViewportWidth = window.innerWidth;
    const readProgress = () => motion.matches ? 0
      : clamp(-hero.getBoundingClientRect().top / entryRange);
    // The turn finishes as the frame pins. Hold the open view briefly before
    // closing, with the wordmark behind the original open display position.
    const readExitProgress = () => motion.matches || hasFailed ? 0 : clamp(
      (stickyTop - copy.getBoundingClientRect().bottom - stickyMargin - holdRange)
      / closeRange,
    );
    function paint() {
      const reveal = motion.matches ? 1 : ease(progressRef.current);
      const closing = motion.matches || hasFailed ? 0 : exitProgressRef.current;
      sceneRef.current?.setScrollProgress(reveal, motion.matches ? 0 : ease(exitProgressRef.current));
      const brand = poweredByRef.current;
      if (brand) {
        // Its position stays anchored behind the open display inside the frame.
        // Only the lid moves away to uncover it; the mark never slides below it.
        brand.style.opacity = String(ease((closing - 0.15) / 0.65));
      }
    }
    function animate(time: number) {
      frame = 0;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = time;
      // On iOS Safari, `scroll` events are throttled during touch drag and
      // momentum fling, while requestAnimationFrame still ticks at full VSync.
      // Re-sample scroll geometry directly on every VSync frame while active.
      if (responsiveVideo.matches && heroInView) {
        targetPhase = readProgress() + readExitProgress();
      }
      // On mobile/Safari, track the finger closely with minimal lag so native
      // momentum scrolling feels 1:1 and buttery smooth at 60/120fps.
      const response = responsiveVideo.matches ? 42 : 14;
      phase += (targetPhase - phase) * (1 - Math.exp(-response * dt));
      if (Math.abs(targetPhase - phase) < 0.0002) phase = targetPhase;
      progressRef.current = clamp(phase);
      exitProgressRef.current = clamp(phase - 1);
      paint();
      const keepPolling =
        responsiveVideo.matches && heroInView && (isTouching || time < keepAliveUntil);
      if (phase !== targetPhase || keepPolling) {
        frame = requestAnimationFrame(animate);
      } else {
        lastTime = 0;
      }
    }
    function bumpMobileLoop(durationMs = 1400) {
      if (responsiveVideo.matches && heroInView) {
        keepAliveUntil = Math.max(keepAliveUntil, performance.now() + durationMs);
      }
      if (!frame) frame = requestAnimationFrame(animate);
    }
    function syncScroll() {
      targetPhase = readProgress() + readExitProgress();
      bumpMobileLoop(1400);
    }
    function onTouchStart() {
      isTouching = true;
      bumpMobileLoop(2000);
    }
    function onTouchMove() {
      isTouching = true;
      bumpMobileLoop(2000);
    }
    function onTouchEnd() {
      isTouching = false;
      // Keep polling at VSync through iOS inertial momentum deceleration.
      bumpMobileLoop(1800);
    }
    function handleWindowResize() {
      // Ignore mobile Safari URL-bar height shifts while actively swiping.
      if (responsiveVideo.matches && isTouching && window.innerWidth === lastViewportWidth) {
        return;
      }
      lastViewportWidth = window.innerWidth;
      resetProgress();
    }
    function resetProgress() {
      stickyTop = Number.parseFloat(getComputedStyle(sticky!).top) || 0;
      stickyMargin = Number.parseFloat(getComputedStyle(sticky!).marginTop) || 0;
      const frameStart = copy!.getBoundingClientRect().bottom - hero!.getBoundingClientRect().top + stickyMargin;
      entryRange = Math.max(1, frameStart - stickyTop);
      holdRange = Math.min(140, window.innerHeight * 0.16, stage!.clientHeight * 0.3);
      closeRange = Math.max(1, Math.min(window.innerHeight * 0.5, stage!.clientHeight * 0.72));
      const sceneHeight = `${frameStart + sticky!.clientHeight + (motion.matches || hasFailed ? 0 : holdRange + closeRange)}px`;
      if (hero!.style.getPropertyValue("--macbook-scene-height") !== sceneHeight) {
        hero!.style.setProperty("--macbook-scene-height", sceneHeight);
      }
      targetPhase = readProgress() + readExitProgress();
      if (!initialized) enteredAtStart = targetPhase === 0;
      // The desktop still uses the height-limited camera fit of this exact render.
      // Narrower stages and restored scroll positions need the live camera.
      setCanPreviewEntry(enteredAtStart && !motion.matches &&
        (responsiveVideo.matches || stage!.clientWidth / stage!.clientHeight >= 2352 / 1280));
      if (!initialized || motion.matches) {
        phase = targetPhase;
        progressRef.current = clamp(phase);
        exitProgressRef.current = clamp(phase - 1);
        initialized = true;
        paint();
      } else {
        // Mobile browser chrome can emit resize events during a swipe. Update
        // the destination without snapping the displayed pose to it.
        syncScroll();
      }
    }
    const heroObserver = new IntersectionObserver(([entry]) => {
      heroInView = entry.isIntersecting;
      if (heroInView && responsiveVideo.matches) bumpMobileLoop(600);
    }, { threshold: 0 });
    heroObserver.observe(hero);
    const resize = new ResizeObserver(() => {
      if (responsiveVideo.matches && isTouching) return;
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
    let generation = 0;
    const responsiveVideo = window.matchMedia("(max-width: 1024px)");
    const smallVideo = window.matchMedia("(width < 500px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    video.muted = true;
    const syncPlayback = () => {
      if (canPresent && revealAllowedRef.current && inView && !document.hidden && !userPaused.current && (!reducedMotion.matches || userPlayed.current)) {
        void video.play().catch(() => { /* The play button remains available if autoplay is blocked. */ });
      } else video.pause();
    };
    syncPlaybackRef.current = syncPlayback;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", syncPlayback);
    reducedMotion.addEventListener("change", syncPlayback);
    const playbackObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.05 });
    playbackObserver.observe(stage);
    function mountPresentation() {
      const currentGeneration = ++generation;
      sceneRef.current?.dispose();
      sceneRef.current = null;
      canPresent = false;
      video!.pause();
      const syncPose = () => {
        const staticView = window.matchMedia("(prefers-reduced-motion: reduce), (max-height: 560px)").matches;
        sceneRef.current?.setScrollProgress(staticView ? 1 : ease(progressRef.current), staticView ? 0 : ease(exitProgressRef.current));
      };
      const onReady = (ready: boolean) => {
        if (disposed || currentGeneration !== generation) return;
        setIsReady(ready);
        setHasFailed(!ready);
        canPresent = !responsiveVideo.matches || !ready;
        if (canPresent) loadDemo(video!);
        syncPlayback();
        syncPose();
      };
      if (responsiveVideo.matches) {
        video!.removeAttribute("src");
        video!.load();
        sceneRef.current = mountMacbookVideo(stage!, onReady);
        syncPose();
        return;
      }
      import("./macbookScene")
      .then(({ mountMacbookScene }) => {
        if (disposed || currentGeneration !== generation) return;
        sceneRef.current = mountMacbookScene(stage!, video!, onReady);
        syncPose();
      })
      .catch(() => onReady(false));
    }
    function changePresentation() {
      setIsReady(false);
      setHasFailed(false);
      mountPresentation();
    }
    mountPresentation();
    responsiveVideo.addEventListener("change", changePresentation);
    smallVideo.addEventListener("change", changePresentation);
    return () => {
      disposed = true;
      responsiveVideo.removeEventListener("change", changePresentation);
      smallVideo.removeEventListener("change", changePresentation);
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
