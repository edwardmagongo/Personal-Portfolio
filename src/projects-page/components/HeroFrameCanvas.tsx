import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

/** Number of JPEGs in public/frames. Regenerate both together with
 *  `./scripts/extract-hero-frames.sh`, which rewrites this constant. */
export const FRAME_COUNT = 241;

interface HeroFrameCanvasProps {
  /** The tall scroll container whose progress drives the frame index. */
  containerRef: RefObject<HTMLElement>;
}

/** Scrubs a preloaded JPEG sequence against scroll position on a canvas.
 *
 *  A `<video>` can't be scrubbed frame-accurately across browsers — seeking
 *  is async and lands on keyframes — so the deconstruction is served as
 *  stills instead. Under reduced motion the sequence collapses to a single
 *  still frame and no loop runs. */
export default function HeroFrameCanvas({ containerRef }: HeroFrameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const images: HTMLImageElement[] = new Array(FRAME_COUNT);
    let currentIdx = -1;
    let raf = 0;

    // Back the canvas with real device pixels; the CSS box stays 100%/100%.
    const sizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Cover fit: fill the stage, crop the overflow, stay centred. Black is
    // painted first so a partially-loaded frame never shows the previous one
    // bleeding out at the edges.
    const draw = (idx: number) => {
      const img = images[idx];
      if (!img || !img.complete || !img.naturalWidth) return;

      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;

      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, cw, ch);

      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);

      currentIdx = idx;
    };

    sizeCanvas();

    // Reduced motion gets one frame, so it never pays for 241 requests.
    const frameCount = reduced ? 1 : FRAME_COUNT;
    for (let i = 0; i < frameCount; i += 1) {
      const img = new Image();
      img.src = `/frames/frame_${String(i + 1).padStart(4, '0')}.jpg`;
      images[i] = img;
      // Paint the opening frame the moment it lands rather than waiting for
      // the first scroll tick, so the hero is never an empty black box.
      if (i === 0) img.onload = () => draw(0);
    }

    // A rAF loop rather than a scroll listener: it reads the real layout
    // position every frame, so it stays correct under Lenis's smooth scroll
    // (which animates position outside of native scroll events) and can't
    // fire more often than the display refreshes.
    const tick = () => {
      const top = container.getBoundingClientRect().top;
      const range = container.offsetHeight - window.innerHeight;
      const progress = range > 0 ? Math.max(0, Math.min(1, -top / range)) : 0;
      const target = Math.round(progress * (FRAME_COUNT - 1));
      // draw() no-ops while a frame is still downloading, and currentIdx is
      // left untouched — so the next tick simply retries.
      if (target !== currentIdx) draw(target);
      raf = requestAnimationFrame(tick);
    };
    if (!reduced) raf = requestAnimationFrame(tick);

    const onResize = () => {
      const idx = currentIdx;
      sizeCanvas();
      currentIdx = -1;
      if (idx >= 0) draw(idx);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [containerRef]);

  return <canvas ref={canvasRef} className="block w-full h-full" />;
}
