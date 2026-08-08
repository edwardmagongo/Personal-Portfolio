import { Fragment, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createStage } from './engine';
import type { StageHandle } from './engine';
import { getLenis } from '../../lib/lenis';
import ContactForm from '../components/ContactForm';
import { PROFILE } from '../data/profile';
import { WORKS } from '../data/works';
import { JOURNAL_ENTRIES } from '../data/journal';
import { EXPLORATIONS } from '../data/explorations';
import { CHAPTERS, CHAR_STAGGER, LERP, SOCIAL_LINKS } from './constants';
import type { Chapter } from './constants';
import './stage.css';

/** Content items fade up after the title has begun resolving. */
const CONTENT_DELAY_BASE = 0.45;
const CONTENT_DELAY_STEP = 0.08;

function revealDelay(index: number) {
  return { transitionDelay: `${CONTENT_DELAY_BASE + index * CONTENT_DELAY_STEP}s` };
}

/** Splits a title into per-character spans carrying a staggered delay.
 *  `\n` becomes a line break without interrupting the stagger count. */
function TitleChars({ title }: { title: string }) {
  let delayIndex = 0;

  return (
    <>
      {title.split('\n').map((line, lineIndex) => (
        <Fragment key={lineIndex}>
          {lineIndex > 0 && <br />}
          {Array.from(line).map((character, charIndex) => {
            if (character === ' ') return <Fragment key={charIndex}> </Fragment>;
            const delay = delayIndex++ * CHAR_STAGGER;
            return (
              <span
                key={charIndex}
                className="stage-char"
                style={{ transitionDelay: `${delay}s` }}
              >
                {character}
              </span>
            );
          })}
        </Fragment>
      ))}
    </>
  );
}

interface LightboxState {
  src: string;
  id: string;
}

export default function StageSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorInnerRef = useRef<HTMLDivElement>(null);
  const cursorOuterRef = useRef<HTMLDivElement>(null);

  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  /** Scrolls to a chapter's position within the section. Lives in a ref so the
   *  click handlers stay stable and the effect owns the geometry. */
  const scrollToProgress = useRef<(progress: number) => void>(() => {});

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const stageEl = stageRef.current;
    if (!section || !canvas || !stageEl) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const finePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    ).matches;
    const showRingCursor = finePointer && !reducedMotion;

    // Cache the nodes once; they're rewritten every frame.
    const chapterEls = CHAPTERS.map((chapter) =>
      stageEl.querySelector<HTMLElement>(`[data-chapter="${chapter.id}"]`)
    );
    const fillEls = CHAPTERS.map((chapter) =>
      stageEl.querySelector<HTMLElement>(`[data-fill="${chapter.id}"]`)
    );
    const railEls = CHAPTERS.map((chapter) =>
      stageEl.querySelector<HTMLElement>(`[data-rail="${chapter.id}"]`)
    );

    const cursorInner = cursorInnerRef.current;
    const cursorOuter = cursorOuterRef.current;

    let cursorX = window.innerWidth / 2;
    let cursorY = window.innerHeight / 2;
    let outerX = cursorX;
    let outerY = cursorY;

    /** How far through the section we are, 0…1, from its own geometry rather
     *  than the document — the page continues above and below this section. */
    function readProgress() {
      const rect = section!.getBoundingClientRect();
      const scrollable = section!.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return 0;
      return Math.min(1, Math.max(0, -rect.top / scrollable));
    }

    // Latched, so the once-only setState never fires from the frame loop twice.
    function paintOverlay(progress: number) {
      CHAPTERS.forEach((chapter, i) => {
        const [start, end] = chapter.range;
        const isActive = progress >= start && progress <= end;
        chapterEls[i]?.classList.toggle('is-active', isActive);
        railEls[i]?.classList.toggle('is-current', isActive);

        const fill = fillEls[i];
        if (fill) {
          const span = 1 / CHAPTERS.length;
          const filled = Math.min(
            1,
            Math.max(0, (progress - i * span) / span)
          );
          fill.style.height = `${filled * 100}%`;
        }
      });

      if (showRingCursor && cursorOuter) {
        outerX += (cursorX - outerX) * LERP.cursor;
        outerY += (cursorY - outerY) * LERP.cursor;
        cursorOuter.style.left = `${outerX}px`;
        cursorOuter.style.top = `${outerY}px`;
      }
    }

    const stage: StageHandle = createStage({
      canvas,
      reducedMotion,
      onFrame: (smoothedProgress) => {
        // Feed the next frame's target, then paint this frame from the
        // inertia-smoothed value so DOM and camera share one timeline.
        stage.setProgress(readProgress());
        paintOverlay(smoothedProgress);
      },
    });

    /** Pins the rail to the content grid's vertical extent — the first card's
     *  top edge to the last card's bottom. Every chapter shares one rail, so
     *  the first chapter's grid is the reference; its intro is usually the
     *  tallest, so the rail normally clears every other chapter's content. */
    function syncRailToContent() {
      const reference = stageEl!.querySelector<HTMLElement>(
        `[data-chapter="${CHAPTERS[0].id}"] .stage-chapter-content`
      );
      if (!reference) return;

      const stageBox = stageEl!.getBoundingClientRect();
      const contentBox = reference.getBoundingClientRect();
      if (contentBox.height <= 0) return;

      stageEl!.style.setProperty('--rail-top', `${contentBox.top - stageBox.top}px`);
      stageEl!.style.setProperty('--rail-height', `${contentBox.height}px`);
      stageEl!.style.setProperty('--rail-transform', 'none');
    }

    /** The contact card (`.stage-contact`) used to borrow the rail's
     *  chapter-1-derived geometry for its own box. That broke down wherever
     *  the contact chapter's own intro (no CTA button) resolved to a
     *  different height than chapter 1's: the gap above the card went out of
     *  step with the matching gap on other chapters, and on short/narrow
     *  viewports the card could end up shorter than its own fields need,
     *  overlapping the submit row. Sizing it from its own chapter's intro
     *  bottom down to the chapter's own padding edge keeps the above-card gap
     *  consistent with every other chapter and gives the card all the room
     *  its own chapter actually has to offer. */
    function syncContactCard() {
      const contactChapter = stageEl!.querySelector<HTMLElement>(
        '[data-chapter="contact"]'
      );
      const contactIntro = contactChapter?.querySelector<HTMLElement>(
        '.stage-chapter-intro'
      );
      if (!contactChapter || !contactIntro) return;

      const stageBox = stageEl!.getBoundingClientRect();
      const chapterBox = contactChapter.getBoundingClientRect();
      const introBox = contactIntro.getBoundingClientRect();
      if (chapterBox.height <= 0) return;

      const chapterStyle = getComputedStyle(contactChapter);
      const rowGap = parseFloat(chapterStyle.rowGap) || 0;
      const contactPadBottom = parseFloat(
        chapterStyle.getPropertyValue('--contact-pad-bottom')
      );
      const paddingBottom = Number.isFinite(contactPadBottom)
        ? contactPadBottom
        : parseFloat(chapterStyle.paddingBottom) || 0;

      const top = introBox.bottom - stageBox.top + rowGap;
      const bottom = chapterBox.bottom - stageBox.top - paddingBottom;

      stageEl!.style.setProperty('--contact-top', `${top}px`);
      stageEl!.style.setProperty('--contact-height', `${Math.max(0, bottom - top)}px`);
    }

    stage.resize(stageEl.clientWidth, stageEl.clientHeight);
    stage.setProgress(readProgress());
    paintOverlay(readProgress());
    syncRailToContent();
    syncContactCard();

    scrollToProgress.current = (progress: number) => {
      const scrollable = section.offsetHeight - window.innerHeight;
      const top = section.offsetTop + scrollable * progress;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(top);
      else window.scrollTo({ top, behavior: 'smooth' });
    };

    function handlePointerMove(event: MouseEvent) {
      cursorX = event.clientX;
      cursorY = event.clientY;
      if (cursorInner) {
        cursorInner.style.left = `${cursorX}px`;
        cursorInner.style.top = `${cursorY}px`;
      }
      stage.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1
      );
    }

    window.addEventListener('mousemove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      stage.resize(stageEl.clientWidth, stageEl.clientHeight);
      // Breakpoints move the padding and re-wrap the intro, so the content
      // grid's extent has to be re-read alongside the canvas.
      syncRailToContent();
      syncContactCard();
    });
    resizeObserver.observe(stageEl);

    // Web fonts land after first paint and change the intro's height, which
    // shifts where the content grid starts.
    document.fonts?.ready
      .then(() => {
        syncRailToContent();
        syncContactCard();
      })
      .catch(() => {});

    // Only burn frames while the section is on screen; the hero above and the
    // footer below should scroll at full speed.
    const visibility = new IntersectionObserver(
      ([entry]) => {
        const inView = entry.isIntersecting;
        if (inView) stage.start();
        else stage.stop();

        document.documentElement.classList.toggle('stage-active', inView);
        const visible = inView && showRingCursor;
        cursorInner?.classList.toggle('is-visible', visible);
        cursorOuter?.classList.toggle('is-visible', visible);
      },
      { threshold: 0 }
    );
    visibility.observe(stageEl);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      resizeObserver.disconnect();
      visibility.disconnect();
      document.documentElement.classList.remove('stage-active');
      stage.dispose();
    };
  }, []);

  // Lightbox: trap Escape and stop the page scrolling underneath.
  useEffect(() => {
    if (!lightbox) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    getLenis()?.stop();

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      getLenis()?.start();
    };
  }, [lightbox]);

  function renderContent(chapter: Chapter) {
    if (chapter.id === 'work') {
      return (
        <div className="stage-work-grid">
          {WORKS.map((work, i) => {
            const CardTag = work.url ? 'a' : 'div';
            const linkProps = work.url
              ? { href: work.url, target: '_blank', rel: 'noopener noreferrer' }
              : {};
            return (
              <CardTag
                key={work.title}
                {...linkProps}
                className="stage-work-card stage-reveal"
                style={revealDelay(i)}
              >
                <img src={work.image} alt={work.title} loading="lazy" />
                <span className="stage-work-veil">
                  <span className="stage-work-pill">
                    View — <em>{work.title}</em>
                  </span>
                </span>
              </CardTag>
            );
          })}
        </div>
      );
    }

    if (chapter.id === 'journal') {
      return (
        <div className="stage-journal-list">
          {JOURNAL_ENTRIES.slice(0, 4).map((entry, i) => (
            <Link
              key={entry.slug}
              to={`/journal/${entry.slug}`}
              className="stage-journal-row stage-reveal"
              style={revealDelay(i)}
            >
              <img src={entry.image} alt="" aria-hidden loading="lazy" />
              <span className="stage-journal-title">{entry.title}</span>
              <span className="stage-journal-meta">
                <span>{entry.readTime}</span>
                <span>{entry.date}</span>
              </span>
            </Link>
          ))}
        </div>
      );
    }

    if (chapter.id === 'explorations') {
      return (
        <div className="stage-expl-grid">
          {EXPLORATIONS.map((src, i) => {
            const id = `stage-expl-${i}`;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLightbox({ src, id })}
                className="stage-expl-tile stage-reveal"
                style={revealDelay(i)}
                aria-label="Open exploration"
              >
                <motion.img layoutId={id} src={src} alt="Exploration" loading="lazy" />
              </button>
            );
          })}
        </div>
      );
    }

    // Closing chapter: the site's footer and contact form, folded into the
    // stage rather than sitting as a separate section below it.
    return (
      <div className="stage-contact">
        <div
          className="stage-contact-form-wrap stage-reveal"
          style={revealDelay(0)}
        >
          <ContactForm />
        </div>

        <div className="stage-contact-bottom">
          <div
            className="stage-contact-footer stage-reveal"
            style={revealDelay(1)}
          >
            <div className="stage-contact-socials">
              {SOCIAL_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="stage-contact-status">
              <span className="stage-status-dot" aria-hidden />
              Available for projects
            </div>
          </div>

          <div className="stage-contact-copyright stage-reveal" style={revealDelay(2)}>
            © {new Date().getFullYear()} {PROFILE.name}. All rights reserved.
          </div>
        </div>
      </div>
    );
  }

  return (
    <section id="stage-section" ref={sectionRef} className="stage-section">
      {/* Outside the stage: these are viewport-fixed and must not be caught
          by the stage's overflow clipping. */}
      <div ref={cursorInnerRef} className="stage-cursor-inner" aria-hidden />
      <div ref={cursorOuterRef} className="stage-cursor-outer" aria-hidden />

      {/* Real anchors at each chapter's scroll offset, so navbar hash links
          and useActiveSection keep working now the sections are pinned. */}
      {CHAPTERS.map((chapter) => (
        <span
          key={chapter.id}
          id={chapter.id}
          className="stage-anchor"
          style={{ top: `calc(${chapter.target} * (100% - 100vh))` }}
          aria-hidden
        />
      ))}

      <div ref={stageRef} className="stage">
        <canvas ref={canvasRef} className="stage-canvas" aria-hidden />

        <div className="stage-overlay">
          {CHAPTERS.map((chapter) => (
            <section
              key={chapter.id}
              data-chapter={chapter.id}
              className={`stage-chapter stage-chapter-${chapter.id}`}
              aria-label={chapter.eyebrow}
            >
              <div className="stage-chapter-intro">
                <span className="stage-eyebrow stage-reveal" style={revealDelay(0)}>
                  <span className="stage-eyebrow-rule" aria-hidden />
                  {chapter.eyebrow}
                </span>

                <h2 className="stage-title">
                  <TitleChars title={chapter.title} />
                </h2>

                <p className="stage-desc">{chapter.blurb}</p>

                {chapter.cta && (
                  chapter.cta.href.startsWith('/') ? (
                    <Link
                      className="stage-cta stage-reveal"
                      style={revealDelay(3)}
                      to={chapter.cta.href}
                    >
                      {chapter.cta.label} <span aria-hidden>→︎</span>
                    </Link>
                  ) : (
                    <a
                      className="stage-cta stage-reveal"
                      style={revealDelay(3)}
                      href={chapter.cta.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {chapter.cta.label} <span aria-hidden>↗︎</span>
                    </a>
                  )
                )}
              </div>

              <div className="stage-chapter-content">{renderContent(chapter)}</div>
            </section>
          ))}
        </div>

        {/* Lives outside the padded overlay so it can align to the stage
            edge; chapters reserve right padding to keep clear of it. */}
        <nav className="stage-story-rail" aria-label="Chapters">
          {CHAPTERS.map((chapter) => (
            <button
              key={chapter.id}
              type="button"
              data-rail={chapter.id}
              className="stage-story-item"
              onClick={() => scrollToProgress.current(chapter.target)}
            >
              <span className="stage-story-label">{chapter.label}</span>
              <span className="stage-story-dash">
                <span data-fill={chapter.id} className="stage-story-fill" />
              </span>
            </button>
          ))}
        </nav>
      </div>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="stage-lightbox"
            onClick={() => setLightbox(null)}
          >
            {/* Same layoutId as the clicked tile: the image flies from grid to
                fullscreen instead of cross-fading in place. */}
            <motion.img layoutId={lightbox.id} src={lightbox.src} alt="Exploration" />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
