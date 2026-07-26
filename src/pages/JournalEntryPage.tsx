import { useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
      <Navbar />

      <article className="pt-32 md:pt-40 pb-24">
        <div className="max-w-[820px] mx-auto px-6 md:px-10">
          <motion.div {...fadeUp}>
            <Link
              to="/#journal"
              className="inline-flex items-center gap-2 text-xs text-muted uppercase tracking-[0.3em] hover:text-text-primary transition-colors mb-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-sm"
            >
              ← Journal
            </Link>

            <h1 className="text-3xl md:text-5xl lg:text-6xl font-display italic leading-[1.05] text-text-primary mb-6">
              {entry.title}
            </h1>

            <div className="flex items-center gap-4 text-xs text-muted uppercase tracking-[0.2em] mb-10">
              <span>{entry.date}</span>
              <span className="w-1 h-1 rounded-full bg-stroke" />
              <span>{entry.readTime}</span>
            </div>
          </motion.div>

          <motion.div
            {...fadeUp}
            className="aspect-[16/9] rounded-3xl overflow-hidden border border-stroke bg-surface mb-12"
          >
            <img src={entry.image} alt={entry.title} className="w-full h-full object-cover" />
          </motion.div>

          {entry.body ? (
            <motion.div {...fadeUp} className="flex flex-col gap-6 text-muted text-base md:text-lg leading-relaxed">
              {entry.body.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
              {entry.repo && (
                <p>
                  <a
                    href={entry.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-text-primary underline underline-offset-4 decoration-stroke hover:decoration-text-primary transition-colors"
                  >
                    View the repo ↗
                  </a>
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div {...fadeUp} className="text-muted text-base md:text-lg leading-relaxed">
              <p>
                The full write-up for this one is still being written — check back soon, or find{' '}
                {PROFILE.name.split(' ')[0]} on{' '}
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-text-primary underline underline-offset-4 decoration-stroke hover:decoration-text-primary transition-colors"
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
              className="flex flex-col sm:flex-row gap-4 mt-20 pt-10 border-t border-stroke/50"
            >
              {prev && (
                <Link
                  to={`/journal/${prev.slug}`}
                  className="group flex-1 rounded-2xl border border-stroke p-5 hover:bg-surface/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <div className="text-xs text-muted uppercase tracking-[0.2em] mb-2">Previous</div>
                  <div className="text-text-primary text-sm sm:text-base line-clamp-2">{prev.title}</div>
                </Link>
              )}
              {next && (
                <Link
                  to={`/journal/${next.slug}`}
                  className="group flex-1 rounded-2xl border border-stroke p-5 text-right hover:bg-surface/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <div className="text-xs text-muted uppercase tracking-[0.2em] mb-2">Next</div>
                  <div className="text-text-primary text-sm sm:text-base line-clamp-2">{next.title}</div>
                </Link>
              )}
            </motion.div>
          )}
        </div>
      </article>

      <ContactFooter />
    </div>
  );
}
