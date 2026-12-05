import type { MacbookSceneControls } from "./macbookScene";

type SpriteVariant = {
  prefix: "small" | "medium";
  frameCount: number;
  tileWidth: number;
  tileHeight: number;
  cols: number;
  rows: number;
  sheetCount: number;
};

const VARIANTS: Record<"small" | "medium", SpriteVariant> = {
  small: {
    prefix: "small",
    frameCount: 91,
    tileWidth: 756,
    tileHeight: 508,
    cols: 2,
    rows: 2,
    sheetCount: 23,
  },
  medium: {
    prefix: "medium",
    frameCount: 91,
    tileWidth: 1200,
    tileHeight: 900,
    cols: 2,
    rows: 2,
    sheetCount: 23,
  },
};

const MAX_DECODED_SHEETS_SMALL = 14;
const MAX_DECODED_SHEETS_MEDIUM = 10;
const PREFETCH_RADIUS = 4;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

type DecodedSheet = ImageBitmap | HTMLImageElement;

function releaseSheet(sheet: DecodedSheet) {
  if ("close" in sheet && typeof sheet.close === "function") {
    sheet.close();
  }
}

/**
 * Full-resolution poses matching the desktop 3D scene, rendered from pre-fetched
 * transparent 2x2 WebP sprite sheets onto a canvas. Draws synchronously inside
 * setScrollProgress (no extra rAF hop) with proactive background ImageBitmap
 * decoding for native 60/120fps scrolling on iOS Safari.
 */
export function mountMacbookVideo(
  host: HTMLElement,
  onReady: (ready: boolean) => void,
): MacbookSceneControls {
  const variant = window.matchMedia("(width < 500px)").matches
    ? VARIANTS.small
    : VARIANTS.medium;
  const isMedium = variant.prefix === "medium";
  const maxDecodedSheets = isMedium ? MAX_DECODED_SHEETS_MEDIUM : MAX_DECODED_SHEETS_SMALL;
  const perSheet = variant.cols * variant.rows;
  const lastFrame = variant.frameCount - 1;
  const turnFrames = Math.floor(lastFrame / 2);

  const canvasWidth = variant.tileWidth;
  const canvasHeight = isMedium ? 720 : variant.tileHeight;

  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    onReady(false);
    return { dispose() {}, setScrollProgress() {} };
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const canUseBitmap =
    typeof fetch === "function" && typeof createImageBitmap === "function";

  const blobs: Array<Blob | null> = Array.from({ length: variant.sheetCount }, () => null);
  const decoded = new Map<number, DecodedSheet>();
  const decoding = new Set<number>();
  const abortController = typeof AbortController !== "undefined" ? new AbortController() : null;
  const fallbackImages: HTMLImageElement[] = [];

  let disposed = false;
  let targetFrame = 0;
  let drawnFrame = -1;
  let frameHandle = 0;
  let hasPresented = false;
  let failedCount = 0;

  function sheetUrl(index: number) {
    return `/video-platform/macbook-frames/${variant.prefix}-${String(index).padStart(2, "0")}.webp`;
  }

  function present() {
    if (!hasPresented && !disposed) {
      hasPresented = true;
      onReady(true);
    }
  }

  function touchDecoded(index: number, sheet: DecodedSheet) {
    decoded.delete(index);
    decoded.set(index, sheet);
    if (!canUseBitmap) return;
    while (decoded.size > maxDecodedSheets) {
      const oldestKey = decoded.keys().next().value;
      if (oldestKey === undefined || oldestKey === index) break;
      const oldestSheet = decoded.get(oldestKey);
      decoded.delete(oldestKey);
      if (oldestSheet) releaseSheet(oldestSheet);
    }
  }

  function ensureDecoded(index: number) {
    if (
      disposed ||
      index < 0 ||
      index >= variant.sheetCount ||
      decoded.has(index) ||
      decoding.has(index)
    ) {
      return;
    }

    const blob = blobs[index];
    if (!blob) return;

    decoding.add(index);
    createImageBitmap(blob)
      .then((bitmap) => {
        decoding.delete(index);
        if (disposed) {
          releaseSheet(bitmap);
          return;
        }
        touchDecoded(index, bitmap);
        if (drawnFrame === -1 || Math.floor(targetFrame / perSheet) === index) {
          drawnFrame = -1;
          paintFrame();
        }
      })
      .catch(() => {
        decoding.delete(index);
      });
  }

  function warmAroundFrame(frameIndex: number) {
    if (!canUseBitmap) return;
    const centerSheet = Math.floor(frameIndex / perSheet);
    ensureDecoded(centerSheet);
    for (let offset = 1; offset <= PREFETCH_RADIUS; offset++) {
      ensureDecoded(centerSheet + offset);
      ensureDecoded(centerSheet - offset);
    }
  }

  function findBestAvailableFrame(requested: number): number {
    const exactSheet = Math.floor(requested / perSheet);
    if (decoded.has(exactSheet)) return requested;

    for (let offset = 1; offset <= lastFrame; offset++) {
      const lower = requested - offset;
      if (lower >= 0 && decoded.has(Math.floor(lower / perSheet))) return lower;
      const upper = requested + offset;
      if (upper <= lastFrame && decoded.has(Math.floor(upper / perSheet))) return upper;
    }
    return -1;
  }

  function paintFrame() {
    frameHandle = 0;
    if (disposed) return;

    warmAroundFrame(targetFrame);

    const frameToDraw = findBestAvailableFrame(targetFrame);
    if (frameToDraw === -1 || frameToDraw === drawnFrame) return;

    const sheetIndex = Math.floor(frameToDraw / perSheet);
    const sheet = decoded.get(sheetIndex);
    if (!sheet) return;

    touchDecoded(sheetIndex, sheet);

    const localIndex = frameToDraw - sheetIndex * perSheet;
    const col = localIndex % variant.cols;
    const row = Math.floor(localIndex / variant.cols);

    ctx!.clearRect(0, 0, canvasWidth, canvasHeight);
    if (isMedium) {
      // Match the phone's close-up framing: smoothly move closer as the angled
      // diagonal narrows into the upright view, keeping full margin at every pose.
      const turnProgress = clamp(frameToDraw / turnFrames);
      const zoom = 1.06 + 0.14 * turnProgress;
      const drawW = variant.tileWidth * zoom;
      const drawH = variant.tileHeight * zoom;
      const dx = (canvasWidth - drawW) / 2;
      const dy = (canvasHeight - drawH) / 2;
      ctx!.drawImage(
        sheet,
        col * variant.tileWidth,
        row * variant.tileHeight,
        variant.tileWidth,
        variant.tileHeight,
        dx,
        dy,
        drawW,
        drawH,
      );
    } else {
      ctx!.drawImage(
        sheet,
        col * variant.tileWidth,
        row * variant.tileHeight,
        variant.tileWidth,
        variant.tileHeight,
        0,
        0,
        canvasWidth,
        canvasHeight,
      );
    }
    drawnFrame = frameToDraw;

    if (frameToDraw === targetFrame || decoded.has(0)) {
      present();
    }
  }

  function schedulePaint() {
    if (!disposed && !frameHandle) {
      frameHandle = requestAnimationFrame(paintFrame);
    }
  }

  function handleLoadFailure() {
    if (disposed) return;
    failedCount++;
    if (failedCount === variant.sheetCount && !hasPresented) {
      onReady(false);
    }
  }

  if (canUseBitmap) {
    // Pre-fetch compressed WebP sheets and proactively pre-decode the opening
    // turn window so iOS Safari never decodes mid-swipe.
    const initialWarmCount = Math.min(maxDecodedSheets - 2, variant.sheetCount);
    for (let i = 0; i < variant.sheetCount; i++) {
      const requestInit: RequestInit & { priority?: string } = {
        signal: abortController?.signal,
        ...(i === 0 ? { priority: "high" } : {}),
      };
      fetch(sheetUrl(i), requestInit)
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.blob();
        })
        .then((blob) => {
          if (disposed) return;
          blobs[i] = blob;
          const activeSheet = Math.floor(targetFrame / perSheet);
          if (i < initialWarmCount || Math.abs(i - activeSheet) <= PREFETCH_RADIUS) {
            ensureDecoded(i);
          }
        })
        .catch(() => {
          handleLoadFailure();
        });
    }
  } else {
    // Fallback for environments without fetch/createImageBitmap.
    for (let i = 0; i < variant.sheetCount; i++) {
      const img = new Image();
      img.decoding = "async";
      if (i === 0) {
        (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "high";
      }
      const markReady = () => {
        if (disposed) return;
        touchDecoded(i, img);
        if (drawnFrame === -1 || Math.floor(targetFrame / perSheet) === i) {
          drawnFrame = -1;
          schedulePaint();
        }
      };
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(markReady, markReady);
        } else {
          markReady();
        }
      };
      img.onerror = handleLoadFailure;
      img.src = sheetUrl(i);
      fallbackImages.push(img);
    }
  }

  return {
    setScrollProgress(progress, exitProgress) {
      const nextFrame = Math.min(
        lastFrame,
        Math.max(0, Math.round((clamp(progress) + clamp(exitProgress)) * turnFrames)),
      );
      if (nextFrame !== targetFrame || drawnFrame === -1) {
        targetFrame = nextFrame;
        // Draw synchronously when called from the scroll controller's rAF tick
        // to avoid a 1-frame rAF ping-pong stall on iOS Safari.
        if (canUseBitmap) {
          paintFrame();
        } else {
          schedulePaint();
        }
      }
    },
    dispose() {
      disposed = true;
      abortController?.abort();
      if (frameHandle) cancelAnimationFrame(frameHandle);
      for (const img of fallbackImages) {
        img.onload = null;
        img.onerror = null;
      }
      decoded.forEach(releaseSheet);
      decoded.clear();
      blobs.fill(null);
      canvas.remove();
    },
  };
}
