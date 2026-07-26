// src/projects-page/components/CursorDot.tsx
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

interface CursorDotProps {
  nameRef: RefObject<HTMLHeadingElement>;
}

const IDLE_DIAMETER = 12;

export default function CursorDot({ nameRef }: CursorDotProps) {
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    if (!dot) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    return setupCursorDot(nameRef, dot);
  }, [nameRef]);

  return (
    <div
      ref={dotRef}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-50 rounded-full opacity-0"
      style={{
        backgroundColor: 'hsl(var(--text))',
        width: IDLE_DIAMETER,
        height: IDLE_DIAMETER,
      }}
    />
  );
}

const LERP_FACTOR = 0.25;

function setupCursorDot(
  nameRef: RefObject<HTMLHeadingElement>,
  dot: HTMLDivElement
) {
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let overName = false;
  let primed = false;
  let rafId = 0;

  function handleMove(e: MouseEvent) {
    targetX = e.clientX;
    targetY = e.clientY;

    if (!primed) {
      x = targetX;
      y = targetY;
      primed = true;
    }

    const nameEl = nameRef.current;
    if (nameEl) {
      const nameRect = nameEl.getBoundingClientRect();
      overName =
        e.clientX >= nameRect.left &&
        e.clientX <= nameRect.right &&
        e.clientY >= nameRect.top &&
        e.clientY <= nameRect.bottom;
    } else {
      overName = false;
    }
  }

  function tick() {
    x += (targetX - x) * LERP_FACTOR;
    y += (targetY - y) * LERP_FACTOR;

    dot.style.opacity = !overName ? '1' : '0';
    dot.style.transform = `translate(${x - IDLE_DIAMETER / 2}px, ${y - IDLE_DIAMETER / 2}px)`;

    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('mousemove', handleMove, { passive: true });
  rafId = requestAnimationFrame(tick);

  return () => {
    window.removeEventListener('mousemove', handleMove);
    cancelAnimationFrame(rafId);
  };
}
