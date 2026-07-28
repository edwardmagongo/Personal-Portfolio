import { useEffect, useRef } from 'react';
import type { MouseEvent, RefObject } from 'react';
import { gsap } from 'gsap';
import HeroFrameCanvas from '../components/HeroFrameCanvas';
import Navbar from '../../components/Navbar';
import NameRevealCanvas from '../components/NameRevealCanvas';
import { PROFILE } from '../data/profile';
import { getLenis } from '../../lib/lenis';

interface HeroProps {
  /** Flips true when the loading screen starts its exit; the entrance
   *  timeline overlaps the curtain lift instead of playing hidden. */
  started: boolean;
  nameRef: RefObject<HTMLHeadingElement>;
}

export default function Hero({ started, nameRef }: HeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  useEffect(() => {
    const mm = gsap.matchMedia(rootRef);

    // Built paused; played when the loader lifts. Under reduced motion no
    // timeline is created, so the content simply renders visible.
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
      tl.fromTo(
        '.name-reveal',
        { opacity: 0, y: 50 },
        { opacity: 1, y: 0, duration: 1.2 },
        0.45
      ).fromTo(
        '.blur-in',
        { opacity: 0, filter: 'blur(10px)', y: 20 },
        { opacity: 1, filter: 'blur(0px)', y: 0, duration: 1, stagger: 0.1 },
        0.65
      );
      tlRef.current = tl;
      return () => {
        tlRef.current = null;
      };
    });

    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (started) tlRef.current?.play();
  }, [started]);

  // The anchor is a zero-height marker inside the pinned stage section, so a
  // native hash jump lands correctly but instantly — hand it to Lenis instead
  // so it matches the smooth scrolling everywhere else on the page.
  const scrollToWork = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('work');
    if (!target) return;
    event.preventDefault();
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(target);
    else target.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    // A tall runway with a pinned stage inside it: scrolling the runway scrubs
    // the lens deconstruction while the stage itself stays put, so the hero
    // fills the viewport the whole way down. `svh` rather than `vh` so a
    // phone's URL bar can't push the fold offscreen. Under reduced motion the
    // runway collapses to one viewport and the stage behaves as an ordinary
    // full-height hero over a single still frame.
    <section
      id="hero"
      ref={rootRef}
      className={`relative font-body ${
        prefersReducedMotion ? 'h-[100svh]' : 'h-[300svh]'
      }`}
    >
      <div className="sticky top-0 h-[100svh] flex flex-col overflow-hidden">
        <div className="absolute inset-0">
          <HeroFrameCanvas containerRef={rootRef} />
          {/* Heavier than the /20 the old video hero used: the lens puts a
              bright glass element directly behind the centred copy, where the
              previous background was uniformly dark. */}
          <div className="absolute inset-0 bg-black/45" />
          <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-bg to-transparent" />
        </div>

        <Navbar />

        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6">
          <div className="blur-in font-ui text-[14px] font-semibold uppercase tracking-[0.35em] text-white/80 mb-8">
            {PROFILE.eyebrow}
          </div>

          <div className="name-reveal relative inline-block mb-6">
            <h1
              ref={nameRef}
              className="font-title text-[56px] md:text-[88px] lg:text-[116px] font-normal leading-[1.0] tracking-[2px] text-[#fff6ed]"
            >
              {PROFILE.name}
            </h1>
            <NameRevealCanvas sourceRef={nameRef} text={PROFILE.name} />
          </div>

          <p className="blur-in font-title text-2xl md:text-3xl leading-none tracking-[1px] text-[#fff6ed] mb-4">
            Software Engineer
          </p>

          <p className="blur-in font-ui text-base font-light leading-[1.7] tracking-[0.5px] text-[#d1d5db] max-w-md mb-8">
            {PROFILE.tagline}
          </p>

          {/* Primary takes the solid pill from the header; the secondary is
              its inverse, so the pair reads as one system. */}
          <div className="blur-in font-ui inline-flex flex-wrap justify-center gap-4">
            <a
              href="#work"
              onClick={scrollToWork}
              className="group inline-flex items-center gap-2 rounded-[20px] bg-white px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-black transition-[transform,background] duration-300 hover:scale-105 hover:bg-[#f0f0f0] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              See Works
              <span
                aria-hidden
                className="inline-block w-[6px] h-[6px] rounded-full border border-black bg-transparent"
              />
            </a>
            <a
              href={`mailto:${PROFILE.email}`}
              className="group inline-flex items-center gap-2 rounded-[20px] border border-white/40 px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white transition-[transform,background,border-color] duration-300 hover:scale-105 hover:border-white hover:bg-white/10 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              Reach out
              <span
                aria-hidden
                className="inline-block w-[6px] h-[6px] rounded-full border border-white bg-transparent"
              />
            </a>
          </div>

        </div>

        {/* Pinned to the bottom edge of the stage rather than riding the
            centred stack, so it reads as a page-level cue. */}
        <div className="blur-in font-ui absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2">
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/50">
            Scroll
          </span>
          <div className="relative w-px h-8 bg-stroke overflow-hidden">
            <span className="absolute left-0 top-0 w-px h-4 bg-text-primary animate-scroll-down motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </section>
  );
}
