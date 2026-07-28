// src/projects-page/components/NameRevealCanvas.tsx
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { getSpotlightRadius, resolveColorToken } from '../lib/cursorReveal';

const RADIUS_GROW_EASE_FACTOR = 0.08;
const RADIUS_SHRINK_EASE_FACTOR = 0.035;
const POSITION_EASE_FACTOR = 0.12;
const MIN_VISIBLE_RADIUS_RATIO = 0.15;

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
  let displayX = 0;
  let displayY = 0;
  let hasDisplayPos = false;
  let pad = 0;
  let rafId = 0;
  let running = false;
  let disposed = false;

  const pointer = { x: 0, y: 0, has: false };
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
    // heading", the caller stops scheduling further frames.
    if (hasClientPos) {
      const rect = source.getBoundingClientRect();
      const x = lastClientX - rect.left;
      const y = lastClientY - rect.top;
      const inside = x >= 0 && x <= rectWidth && y >= 0 && y <= rectHeight;
      pointer.has = inside;
      if (inside) {
        pointer.x = x;
        pointer.y = y;
      }
    } else {
      pointer.has = false;
    }

    // Ease the disc's radius toward its target (full size while hovering,
    // zero once not) instead of snapping instantly, so entering/leaving the
    // heading reads as a smooth grow/shrink rather than a hard pop. Shrink
    // eases slower than grow — leaving reads as a lingering fade rather
    // than mirroring the entrance at the same speed.
    const targetRadius = pointer.has ? radius : 0;
    const radiusEaseFactor = pointer.has ? RADIUS_GROW_EASE_FACTOR : RADIUS_SHRINK_EASE_FACTOR;
    displayRadius += (targetRadius - displayRadius) * radiusEaseFactor;

    // The shrink above is an asymptotic ease — left alone it drags out an
    // imperceptibly slow tail where a small "leftover dot" lingers at the
    // exit point for a couple of seconds before finally reaching zero. Once
    // it's shrunk below a small, barely-visible size, snap the rest of the
    // way to zero instead of letting it hang around.
    if (!pointer.has && displayRadius < radius * MIN_VISIBLE_RADIUS_RATIO) {
      displayRadius = 0;
    }

    // Ease the drawn position toward the real cursor too, at the same speed
    // RingCursor trails at — otherwise the cursor hiding and the reveal
    // taking over reads as an instant snap-forward, since the cursor lags
    // behind the real pointer but the reveal was drawing at the raw,
    // unlagged position.
    // Snap to the entry point the moment the cursor arrives (no lag on
    // entry itself, so there's no long chase-from-nowhere), then ease
    // continuously while hovering, and reset on exit so the next entry
    // starts fresh rather than resuming from a stale position.
    if (pointer.has) {
      if (!hasDisplayPos) {
        displayX = pointer.x;
        displayY = pointer.y;
        hasDisplayPos = true;
      } else {
        displayX += (pointer.x - displayX) * POSITION_EASE_FACTOR;
        displayY += (pointer.y - displayY) * POSITION_EASE_FACTOR;
      }
    } else {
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
