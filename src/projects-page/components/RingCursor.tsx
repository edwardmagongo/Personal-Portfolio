import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import './ringCursor.css';

/** How fast the outer ring chases the pointer. Matches the stage section's
 *  own ring so the two feel like one cursor. */
const OUTER_LERP = 0.2;

interface RingCursorProps {
  /** Parked while the pointer is over the name, so the ring never sits on
   *  top of the name-reveal effect. */
  nameRef: RefObject<HTMLHeadingElement>;
}

/** The site's cursor: a hard inner dot that snaps to the pointer and a wide
 *  outer ring that trails it. Replaces the native cursor wherever a real
 *  pointer exists; touch and reduced-motion users keep the default. */
export default function RingCursor({ nameRef }: RingCursorProps) {
  const innerRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const inner = innerRef.current;
    const outer = outerRef.current;
    if (!inner || !outer) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const root = document.documentElement;
    root.classList.add('ring-cursor-active');

    let cursorX = window.innerWidth / 2;
    let cursorY = window.innerHeight / 2;
    let outerX = cursorX;
    let outerY = cursorY;
    let primed = false;
    let rafId = 0;

    const overName = () => {
      const nameEl = nameRef.current;
      if (!nameEl) return false;
      const r = nameEl.getBoundingClientRect();
      return (
        cursorX >= r.left &&
        cursorX <= r.right &&
        cursorY >= r.top &&
        cursorY <= r.bottom
      );
    };

    const handleMove = (event: MouseEvent) => {
      cursorX = event.clientX;
      cursorY = event.clientY;

      // Jump the trailing ring into place on the first move so it doesn't
      // sweep in from the centre of the screen.
      if (!primed) {
        outerX = cursorX;
        outerY = cursorY;
        primed = true;
      }

      inner.style.left = `${cursorX}px`;
      inner.style.top = `${cursorY}px`;
    };

    const tick = () => {
      outerX += (cursorX - outerX) * OUTER_LERP;
      outerY += (cursorY - outerY) * OUTER_LERP;
      outer.style.left = `${outerX}px`;
      outer.style.top = `${outerY}px`;

      const visible = primed && !overName();
      inner.classList.toggle('is-visible', visible);
      outer.classList.toggle('is-visible', visible);

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      cancelAnimationFrame(rafId);
      root.classList.remove('ring-cursor-active');
    };
  }, [nameRef]);

  return (
    <>
      <div ref={innerRef} aria-hidden className="ring-cursor-inner" />
      <div ref={outerRef} aria-hidden className="ring-cursor-outer" />
    </>
  );
}
