// src/projects-page/components/NameRevealCanvas.tsx
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { getSpotlightRadius, resolveColorToken } from '../lib/cursorReveal';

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

const FADE_ALPHA = 0.04;
const SPACING_RATIO = 1 / 3;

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
  let pad = 0;
  let rafId = 0;
  let disposed = false;

  const pointer = { x: 0, y: 0, has: false };
  const prevPaint = { x: 0, y: 0 };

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
    trailCtx.clearRect(0, 0, width, height);
    drawReveal();
    pointer.has = false;
  }

  function stampDab(x: number, y: number) {
    trailCtx.globalCompositeOperation = 'source-over';
    trailCtx.fillStyle = 'rgba(255,255,255,1)';
    trailCtx.beginPath();
    trailCtx.arc(x, y, radius, 0, Math.PI * 2);
    trailCtx.fill();
  }

  function paintStroke() {
    if (!pointer.has) return;
    const dx = pointer.x - prevPaint.x;
    const dy = pointer.y - prevPaint.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const spacing = radius * SPACING_RATIO;

    if (dist < spacing) {
      stampDab(pointer.x + pad, pointer.y + pad);
    } else {
      const steps = Math.ceil(dist / spacing);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        stampDab(prevPaint.x + dx * t + pad, prevPaint.y + dy * t + pad);
      }
    }
    prevPaint.x = pointer.x;
    prevPaint.y = pointer.y;
  }

  function fadeTrail() {
    trailCtx.globalCompositeOperation = 'destination-out';
    trailCtx.fillStyle = `rgba(0,0,0,${FADE_ALPHA})`;
    trailCtx.fillRect(0, 0, width, height);
    trailCtx.globalCompositeOperation = 'source-over';
  }

  function renderFrame() {
    fadeTrail();
    paintStroke();

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(revealLayer, 0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(trailLayer, 0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';

    rafId = requestAnimationFrame(renderFrame);
  }

  function handleMove(e: MouseEvent) {
    const rect = source.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const inside = x >= 0 && x <= rectWidth && y >= 0 && y <= rectHeight;

    if (!inside) {
      pointer.has = false;
      return;
    }
    if (!pointer.has) {
      prevPaint.x = x;
      prevPaint.y = y;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.has = true;
  }

  function handleResize() {
    measure();
  }

  document.fonts.ready.then(() => {
    if (disposed) return;
    measure();
    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('resize', handleResize);
    rafId = requestAnimationFrame(renderFrame);
  });

  return () => {
    disposed = true;
    window.removeEventListener('mousemove', handleMove);
    window.removeEventListener('resize', handleResize);
    cancelAnimationFrame(rafId);
  };
}
