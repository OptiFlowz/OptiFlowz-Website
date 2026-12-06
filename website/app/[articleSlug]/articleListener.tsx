"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import PlaybackIcon from "../components/playbackIcon";
import NarrationOptions from "./narrationOptions";
import styles from "./articleListener.module.css";

function clock(seconds: number) {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

type ArticleListenerProps = {
    src: string;
    duration: number;
    title?: string;
    category?: string;
    artwork?: string;
};

export default function ArticleListener({
    src,
    duration,
    title = "OptiFlowz Article",
    category = "OptiFlowz Blog",
    artwork,
}: ArticleListenerProps) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const barAnchorRef = useRef<HTMLDivElement>(null);
    const [playing, setPlaying] = useState(false);
    const [started, setStarted] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const [failed, setFailed] = useState(false);
    const [ended, setEnded] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [inlineVisible, setInlineVisible] = useState(true);
    const [miniDismissed, setMiniDismissed] = useState(false);

    useEffect(() => {
        const audio = audioRef.current;
        const pause = () => audio?.pause();
        window.addEventListener("pagehide", pause);
        return () => {
            window.removeEventListener("pagehide", pause);
            pause();
        };
    }, []);

    // Track when the inline player scrolls out of view so the sticky mini-player can take over.
    useEffect(() => {
        const anchor = barAnchorRef.current;
        if (!anchor || typeof IntersectionObserver === "undefined") return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                setInlineVisible(entry.isIntersecting);
            },
            { threshold: 0.1 }
        );

        observer.observe(anchor);
        return () => observer.disconnect();
    }, []);

    const seekTo = useCallback(
        (nextSeconds: number) => {
            const audio = audioRef.current;
            const total = audio && Number.isFinite(audio.duration) && audio.duration > 0
                ? audio.duration
                : duration;
            const clamped = Math.min(Math.max(0, nextSeconds), total);
            if (audio) audio.currentTime = clamped;
            setElapsed(clamped);
        },
        [duration]
    );

    const toggle = useCallback(async () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (!failed && !audio.paused) {
            audio.pause();
            return;
        }
        if (failed) {
            // A failed media request can be cached by the browser.
            audio.src = `${src}?retry=${Date.now()}`;
            audio.load();
        }
        setFailed(false);
        setMiniDismissed(false);
        try {
            await audio.play();
        } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
        }
    }, [failed, src]);

    // Wire Media Session API for iOS/Android lock-screen & macOS media controls.
    useEffect(() => {
        if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;

        const session = navigator.mediaSession;
        const resolvedArtwork = artwork
            ? new URL(artwork, window.location.origin).href
            : new URL("/logo.webp", window.location.origin).href;

        try {
            session.metadata = new MediaMetadata({
                title,
                artist: "OptiFlowz",
                album: category,
                artwork: [{ src: resolvedArtwork }],
            });
        } catch {
            // Ignore browsers with partial MediaMetadata support.
        }

        const safeSetHandler = (
            action: MediaSessionAction,
            handler: MediaSessionActionHandler | null
        ) => {
            try {
                session.setActionHandler(action, handler);
            } catch {
                // Action not supported on this platform.
            }
        };

        safeSetHandler("play", () => {
            void toggle();
        });
        safeSetHandler("pause", () => {
            audioRef.current?.pause();
        });
        safeSetHandler("stop", () => {
            const audio = audioRef.current;
            if (!audio) return;
            audio.pause();
            audio.currentTime = 0;
            setElapsed(0);
            setStarted(false);
        });
        safeSetHandler("seekbackward", (details) => {
            const step = details.seekOffset ?? 15;
            seekTo((audioRef.current?.currentTime ?? 0) - step);
        });
        safeSetHandler("seekforward", (details) => {
            const step = details.seekOffset ?? 15;
            seekTo((audioRef.current?.currentTime ?? 0) + step);
        });
        safeSetHandler("seekto", (details) => {
            if (typeof details.seekTime === "number") {
                seekTo(details.seekTime);
            }
        });

        return () => {
            safeSetHandler("play", null);
            safeSetHandler("pause", null);
            safeSetHandler("stop", null);
            safeSetHandler("seekbackward", null);
            safeSetHandler("seekforward", null);
            safeSetHandler("seekto", null);
            try {
                session.playbackState = "none";
            } catch {
                // Ignore cleanup errors.
            }
        };
    }, [title, category, artwork, toggle, seekTo]);

    useEffect(() => {
        if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
        const session = navigator.mediaSession;
        try {
            session.playbackState = playing ? "playing" : started ? "paused" : "none";
            if (started && typeof session.setPositionState === "function") {
                const audio = audioRef.current;
                const total = audio && Number.isFinite(audio.duration) && audio.duration > 0
                    ? audio.duration
                    : duration;
                session.setPositionState({
                    duration: total,
                    playbackRate: speed,
                    position: Math.min(elapsed, total),
                });
            }
        } catch {
            // Ignore out-of-range transient position updates.
        }
    }, [playing, started, elapsed, duration, speed]);

    let label = "Listen to article";
    if (failed) label = "Retry audio";
    else if (playing) label = "Pause audio";
    else if (ended) label = "Listen again";
    else if (started) label = "Resume audio";

    const showMiniPlayer = started && !ended && !inlineVisible && !miniDismissed;
    const playedPercent = `${Math.min(100, (elapsed / Math.max(1, duration)) * 100)}%`;

    return (
        <div ref={barAnchorRef} role="group" aria-label="Article narration">
            <audio ref={audioRef} src={src} preload="none"
                onPlay={() => {
                    setPlaying(true);
                    setStarted(true);
                    setEnded(false);
                    setMiniDismissed(false);
                }}
                onPause={() => setPlaying(false)}
                onEnded={() => { setPlaying(false); setStarted(false); setEnded(true); }}
                onError={() => { setPlaying(false); setFailed(true); }}
                onTimeUpdate={event => setElapsed(event.currentTarget.currentTime)} />
            <div className={styles.bar}>
                <button type="button" className={styles.toggle} data-expanded={started} onClick={toggle} aria-label={label}>
                    <span className={styles.disc}><PlaybackIcon playing={playing} /></span>
                    {!started && <span className={styles.intro}>{label}</span>}
                </button>
                {started && <>
                    <span className={styles.time}>{clock(elapsed)}</span>
                    <input type="range" className={styles.seek} aria-label="Seek through article"
                        aria-valuetext={`${clock(elapsed)} of ${clock(duration)}`}
                        min={0} max={duration} step="1" value={Math.min(elapsed, duration)}
                        style={{ "--played": playedPercent } as CSSProperties}
                        onChange={event => seekTo(event.currentTarget.valueAsNumber)} />
                </>}
                <span className={styles.time}>{clock(duration)}{!started && " min"}</span>
                <NarrationOptions key={started ? "settings" : "info"} started={started} speed={speed}
                    onSpeed={rate => {
                        const audio = audioRef.current;
                        if (audio) {
                            audio.defaultPlaybackRate = rate;
                            audio.playbackRate = rate;
                        }
                        setSpeed(rate);
                    }} />
            </div>
            {failed && <span className={styles.error} role="status">Audio couldn’t load. Try playing it again.</span>}

            {typeof document !== "undefined" && showMiniPlayer && createPortal(
                <div className={styles.miniPlayer} role="region" aria-label="Sticky audio player">
                    <button
                        type="button"
                        className={styles.miniToggle}
                        onClick={toggle}
                        aria-label={playing ? "Pause audio" : "Resume audio"}
                    >
                        <span className={styles.miniDisc}><PlaybackIcon playing={playing} /></span>
                    </button>

                    <div className={styles.miniBody}>
                        <div className={styles.miniHeader}>
                            <span className={styles.miniTitle}>{title}</span>
                            <span className={styles.miniClock}>
                                {clock(elapsed)} / {clock(duration)}
                            </span>
                        </div>
                        <input
                            type="range"
                            className={`${styles.seek} ${styles.miniSeek}`}
                            aria-label="Seek through article"
                            aria-valuetext={`${clock(elapsed)} of ${clock(duration)}`}
                            min={0}
                            max={duration}
                            step="1"
                            value={Math.min(elapsed, duration)}
                            style={{ "--played": playedPercent } as CSSProperties}
                            onChange={event => seekTo(event.currentTarget.valueAsNumber)}
                        />
                    </div>

                    <button
                        type="button"
                        className={styles.miniClose}
                        aria-label="Close mini audio player"
                        onClick={() => {
                            audioRef.current?.pause();
                            setMiniDismissed(true);
                        }}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                    </button>
                </div>,
                document.body
            )}
        </div>
    );
}
