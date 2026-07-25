// src/projects-page/components/HeroCursorDot.tsx
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { getSpotlightRadius } from '../lib/cursorReveal';

interface HeroCursorDotProps {
  heroRef: RefObject<HTMLDivElement>;
  nameRef: RefObject<HTMLHeadingElement>;
}

const IDLE_DIAMETER = 12;

export default function HeroCursorDot({ heroRef, nameRef }: HeroCursorDotProps) {
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const dot = dotRef.current;
    if (!hero || !dot) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    return setupCursorDot(hero, nameRef, dot);
  }, [heroRef, nameRef]);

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
  hero: HTMLDivElement,
  nameRef: RefObject<HTMLHeadingElement>,
  dot: HTMLDivElement
) {
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let targetDiameter = IDLE_DIAMETER;
  let diameter = IDLE_DIAMETER;
  let visible = false;
  let overName = false;
  let rafId = 0;

  function handleMove(e: MouseEvent) {
    const heroRect = hero.getBoundingClientRect();
    const inside =
      e.clientX >= heroRect.left &&
      e.clientX <= heroRect.right &&
      e.clientY >= heroRect.top &&
      e.clientY <= heroRect.bottom;

    visible = inside;
    if (!inside) {
      overName = false;
      return;
    }

    targetX = e.clientX;
    targetY = e.clientY;

    const nameEl = nameRef.current;
    if (nameEl) {
      const nameRect = nameEl.getBoundingClientRect();
      overName =
        e.clientX >= nameRect.left &&
        e.clientX <= nameRect.right &&
        e.clientY >= nameRect.top &&
        e.clientY <= nameRect.bottom;
      targetDiameter = overName ? getSpotlightRadius(nameEl) * 2 : IDLE_DIAMETER;
    } else {
      overName = false;
    }
  }

  function tick() {
    x += (targetX - x) * LERP_FACTOR;
    y += (targetY - y) * LERP_FACTOR;
    diameter += (targetDiameter - diameter) * LERP_FACTOR;

    dot.style.opacity = visible && !overName ? '1' : '0';
    dot.style.width = `${diameter}px`;
    dot.style.height = `${diameter}px`;
    dot.style.transform = `translate(${x - diameter / 2}px, ${y - diameter / 2}px)`;

    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('mousemove', handleMove, { passive: true });
  rafId = requestAnimationFrame(tick);

  return () => {
    window.removeEventListener('mousemove', handleMove);
    cancelAnimationFrame(rafId);
  };
}
