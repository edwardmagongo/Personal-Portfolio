// src/projects-page/components/NameRevealCanvas.tsx
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { getSpotlightRadius, resolveColorToken } from '../lib/cursorReveal';

const RADIUS_TRANSITION_MS = 650;
const POSITION_EASE_FACTOR = 0.12;

/** Decelerating curve for the radius tween — fast at first, settling in
 *  smoothly, but unlike a proportional lerp it actually reaches 0 (or the
 *  full radius) at a fixed, predictable time instead of creeping forever. */
function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}

interface NameRevealCanvasProps {
  sourceRef: RefObject<HTMLHeadingElement>;
  text: string;
}

export default function NameRevealCanvas({ sourceRef, text }: NameRevealCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const source = sourceRef.current;
    const canvas = canvasRef.current;
    if (!source || !canvas) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    return setupNameReveal(source, canvas, text);
  }, [sourceRef, text]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute block"
    />
  );
}

function setupNameReveal(source: HTMLHeadingElement, canvas: HTMLCanvasElement, text: string) {
  const ctx = canvas.getContext('2d')!;
  const trailLayer = document.createElement('canvas');
  const trailCtx = trailLayer.getContext('2d')!;
  const revealLayer = document.createElement('canvas');
  const revealCtx = revealLayer.getContext('2d')!;
  if (!ctx || !trailCtx || !revealCtx) return;

  const dpr = Math.max(1, window.devicePixelRatio || 1);
  let rectWidth = 0;
  let rectHeight = 0;
  let width = 0;
  let height = 0;
  let radius = 0;
  let displayRadius = 0;
  let radiusTweenFrom = 0;
  let radiusTweenTo = 0;
  let radiusTweenStart = 0;
  let radiusTweenTarget = 0;
  let displayX = 0;
  let displayY = 0;
  let hasDisplayPos = false;
  let pad = 0;
  let rafId = 0;
  let running = false;
  let disposed = false;

  const pointer = { has: false };
  let lastClientX = 0;
  let lastClientY = 0;
  let hasClientPos = false;

  function sizeLayer(layer: HTMLCanvasElement, layerCtx: CanvasRenderingContext2D) {
    layer.width = Math.round(width * dpr);
    layer.height = Math.round(height * dpr);
    layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawReveal() {
    revealCtx.clearRect(0, 0, width, height);
    revealCtx.fillStyle = resolveColorToken('--text');
    revealCtx.fillRect(0, 0, width, height);

    const style = getComputedStyle(source);
    revealCtx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize}/${style.lineHeight} ${style.fontFamily}`;
    if ('letterSpacing' in revealCtx) {
      (revealCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        style.letterSpacing;
    }
    revealCtx.textBaseline = 'alphabetic';
    revealCtx.textAlign = 'center';
    const metrics = revealCtx.measureText(text);
    const textBlockHeight = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
    const baselineY = (height - textBlockHeight) / 2 + metrics.fontBoundingBoxAscent;
    revealCtx.fillStyle = resolveColorToken('--bg');
    revealCtx.fillText(text, width / 2, baselineY);
  }

  function measure() {
    const rect = source.getBoundingClientRect();
    rectWidth = rect.width;
    rectHeight = rect.height;
    radius = getSpotlightRadius(source);
    pad = radius;

    width = rectWidth + pad * 2;
    height = rectHeight + pad * 2;

    canvas.style.left = `${-pad}px`;
    canvas.style.top = `${-pad}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    sizeLayer(trailLayer, trailCtx);
    sizeLayer(revealLayer, revealCtx);
    drawReveal();
    renderOnce();
  }

  function stampDab(x: number, y: number, r: number) {
    trailCtx.fillStyle = 'rgba(255,255,255,1)';
    trailCtx.beginPath();
    trailCtx.arc(x, y, r, 0, Math.PI * 2);
    trailCtx.fill();
  }

  function renderOnce() {
    // Re-derive pointer position from the last known raw client coords and a
    // fresh rect every call, rather than trusting a cached element-relative
    // position — this is what keeps the reveal correct across scroll (Lenis
    // doesn't fire native scroll events, so there's nothing else to hook)
    // and lets the loop self-idle: once this resolves to "not over the
    // heading" and the disc has fully shrunk, the caller stops scheduling
    // further frames.
    let localX = 0;
    let localY = 0;
    if (hasClientPos) {
      const rect = source.getBoundingClientRect();
      localX = lastClientX - rect.left;
      localY = lastClientY - rect.top;
      pointer.has = localX >= 0 && localX <= rectWidth && localY >= 0 && localY <= rectHeight;
    } else {
      pointer.has = false;
    }

    // Tween the disc's radius to its target — full size while hovering, zero
    // once not — over a fixed duration with the same curve both ways, so
    // leaving plays as the exact mirror of entering. A proportional lerp
    // (ease toward target by a fraction of the remaining distance every
    // frame) looks smooth at first but its per-frame movement shrinks along
    // with the remaining distance, so it visibly stalls just before the end
    // — a timed tween instead moves a consistent, decelerating amount every
    // frame and actually arrives, rather than crawling asymptotically.
    const targetRadius = pointer.has ? radius : 0;
    if (targetRadius !== radiusTweenTarget) {
      radiusTweenFrom = displayRadius;
      radiusTweenTo = targetRadius;
      radiusTweenStart = performance.now();
      radiusTweenTarget = targetRadius;
    }
    const tweenProgress = Math.min(
      1,
      (performance.now() - radiusTweenStart) / RADIUS_TRANSITION_MS
    );
    displayRadius =
      radiusTweenFrom + (radiusTweenTo - radiusTweenFrom) * easeOutCubic(tweenProgress);

    // Ease the drawn position toward the real cursor continuously — not just
    // while hovering. Freezing it the moment the pointer left the heading
    // was what made the shrinking disc read as a dot abandoned on the name
    // rather than shrinking into the cursor, which has already moved on.
    // Snap on a fresh entry so there's no long chase-from-nowhere, then keep
    // chasing the live pointer the whole time — hovering or not — until the
    // disc is fully hidden again.
    if (hasClientPos) {
      if (!hasDisplayPos && pointer.has) {
        displayX = localX;
        displayY = localY;
        hasDisplayPos = true;
      } else if (hasDisplayPos) {
        displayX += (localX - displayX) * POSITION_EASE_FACTOR;
        displayY += (localY - displayY) * POSITION_EASE_FACTOR;
      }
    }
    if (!pointer.has && displayRadius === 0) {
      hasDisplayPos = false;
    }

    trailCtx.clearRect(0, 0, width, height);
    if (displayRadius > 0.5) {
      stampDab(displayX + pad, displayY + pad, displayRadius);
    }

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(revealLayer, 0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(trailLayer, 0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }

  function renderFrame() {
    renderOnce();
    if (pointer.has || displayRadius > 0.5) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      running = false;
    }
  }

  function ensureRunning() {
    if (running) return;
    running = true;
    rafId = requestAnimationFrame(renderFrame);
  }

  function handleMove(e: MouseEvent) {
    lastClientX = e.clientX;
    lastClientY = e.clientY;
    hasClientPos = true;
    ensureRunning();
  }

  function handleLeave() {
    hasClientPos = false;
    ensureRunning();
  }

  function handleResize() {
    measure();
  }

  document.fonts.ready.then(() => {
    if (disposed) return;
    measure();
    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('resize', handleResize);
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('blur', handleLeave);
  });

  return () => {
    disposed = true;
    window.removeEventListener('mousemove', handleMove);
    window.removeEventListener('resize', handleResize);
    document.removeEventListener('mouseleave', handleLeave);
    window.removeEventListener('blur', handleLeave);
    cancelAnimationFrame(rafId);
  };
}
