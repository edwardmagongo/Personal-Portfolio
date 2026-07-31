import { useEffect, useRef } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import Navbar from '../components/Navbar';
import ContactFooter from '../projects-page/sections/ContactFooter';
import { JOURNAL_ENTRIES } from '../projects-page/data/journal';
import { PROFILE } from '../projects-page/data/profile';
import { fadeUp } from '../lib/motion';

export default function JournalEntryPage() {
  const { slug } = useParams<{ slug: string }>();
  const entry = JOURNAL_ENTRIES.find((e) => e.slug === slug);
  const index = entry ? JOURNAL_ENTRIES.indexOf(entry) : -1;
  const prev = index > 0 ? JOURNAL_ENTRIES[index - 1] : undefined;
  const next = index >= 0 && index < JOURNAL_ENTRIES.length - 1 ? JOURNAL_ENTRIES[index + 1] : undefined;

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const articleRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: articleRef,
    offset: ['start start', 'end end'],
  });
  const readProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  const imageWrapRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: imageProgress } = useScroll({
    target: imageWrapRef,
    offset: ['start end', 'end start'],
  });
  const imageY = useTransform(imageProgress, [0, 1], [-24, 24]);

  useEffect(() => {
    if (!entry) return;
    const prevTitle = document.title;
    document.title = `${entry.title} — ${PROFILE.name}`;
    return () => {
      document.title = prevTitle;
    };
  }, [entry]);

  if (!entry) return <Navigate to="/#journal" replace />;

  return (
    <div className="font-body bg-bg text-text-primary min-h-screen">
      {/* Hairline reading-progress indicator, using the site's one accent
          gradient rather than introducing a new color. */}
      <motion.div
        aria-hidden
        className="fixed top-0 left-0 right-0 h-[2px] accent-gradient origin-left z-[60]"
        style={{ scaleX: prefersReducedMotion ? 1 : readProgress }}
      />

      <Navbar />

      <article ref={articleRef} className="pt-32 md:pt-40">
        <div className="max-w-[820px] mx-auto px-6 md:px-10">
          <motion.div {...fadeUp}>
            <Link
              to="/#journal"
              className="font-ui inline-flex items-center gap-2 text-[11px] font-semibold text-white/60 uppercase tracking-[0.35em] hover:text-white transition-colors mb-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-sm"
            >
              ←︎ Journal
            </Link>

            <h1 className="font-title text-3xl md:text-5xl lg:text-6xl leading-[1.05] tracking-[1px] text-[#fff6ed] mb-6">
              {entry.title}
            </h1>

            <div className="font-ui flex items-center gap-4 text-[11px] font-semibold text-white/60 uppercase tracking-[0.35em] mb-8">
              <span>{entry.date}</span>
              <span className="w-[3px] h-[3px] rounded-full bg-white/20" />
              <span>{entry.readTime}</span>
            </div>
          </motion.div>

          <motion.div
            {...fadeUp}
            ref={imageWrapRef}
            className="aspect-[16/9] rounded-3xl overflow-hidden border border-stroke bg-surface mb-8"
          >
            <motion.img
              src={entry.image}
              alt={entry.title}
              className="w-full h-full object-cover"
              style={{ y: prefersReducedMotion ? 0 : imageY, scale: 1.08 }}
            />
          </motion.div>

          {entry.body ? (
            <motion.div
              {...fadeUp}
              className="font-ui flex flex-col gap-6 text-base md:text-lg font-light leading-[1.7] tracking-[0.5px] text-[#d1d5db]"
            >
              {entry.body.map((paragraph, i) => (
                <p
                  key={i}
                  className={
                    i === 0
                      ? 'first-letter:font-title first-letter:text-[#fff6ed] first-letter:text-6xl first-letter:leading-[0.8] first-letter:float-left first-letter:mr-3 first-letter:mt-1'
                      : undefined
                  }
                >
                  {paragraph}
                </p>
              ))}
              {entry.repo && (
                <p>
                  <a
                    href={entry.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#fff6ed] underline underline-offset-4 decoration-stroke hover:decoration-[#fff6ed] transition-colors"
                  >
                    View the repo ↗︎
                  </a>
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              {...fadeUp}
              className="font-ui text-base md:text-lg font-light leading-[1.7] tracking-[0.5px] text-[#d1d5db]"
            >
              <p>
                The full write-up for this one is still being written — check back soon, or find{' '}
                {PROFILE.name.split(' ')[0]} on{' '}
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#fff6ed] underline underline-offset-4 decoration-stroke hover:decoration-[#fff6ed] transition-colors"
                >
                  GitHub
                </a>{' '}
                in the meantime.
              </p>
            </motion.div>
          )}

          {(prev || next) && (
            <motion.div
              {...fadeUp}
              className="font-ui flex flex-col sm:flex-row gap-6 mt-10 pt-10 border-t border-stroke/50"
            >
              {prev ? (
                <Link
                  to={`/journal/${prev.slug}`}
                  className="group flex-1 flex flex-col items-start gap-3 focus-visible:outline-none"
                >
                  <span className="inline-flex items-center gap-2 rounded-[20px] border border-white/40 px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white transition-[transform,background,border-color] duration-300 group-hover:scale-105 group-hover:border-white group-hover:bg-white/10 group-focus-visible:ring-2 group-focus-visible:ring-white/40">
                    <span aria-hidden className="inline-block w-[6px] h-[6px] rounded-full border border-white bg-transparent" />
                    Previous
                  </span>
                  <span className="font-title text-lg text-[#fff6ed] leading-snug line-clamp-2">
                    {prev.title}
                  </span>
                </Link>
              ) : (
                <div className="flex-1" />
              )}

              {next ? (
                <Link
                  to={`/journal/${next.slug}`}
                  className="group flex-1 flex flex-col items-end gap-3 text-right focus-visible:outline-none"
                >
                  <span className="inline-flex items-center gap-2 rounded-[20px] bg-white px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-black transition-[transform,background] duration-300 group-hover:scale-105 group-hover:bg-[#f0f0f0] group-focus-visible:ring-2 group-focus-visible:ring-white/40">
                    Next
                    <span aria-hidden className="inline-block w-[6px] h-[6px] rounded-full border border-black bg-transparent" />
                  </span>
                  <span className="font-title text-lg text-[#fff6ed] leading-snug line-clamp-2">
                    {next.title}
                  </span>
                </Link>
              ) : (
                <div className="flex-1" />
              )}
            </motion.div>
          )}
        </div>
      </article>

      <ContactFooter />
    </div>
  );
}
