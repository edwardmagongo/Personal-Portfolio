import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import ContactFooter from '../projects-page/sections/ContactFooter';
import { JOURNAL_ENTRIES } from '../projects-page/data/journal';
import { PROFILE } from '../projects-page/data/profile';
import { fadeUp } from '../lib/motion';

export default function JournalListPage() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `Journal — ${PROFILE.name}`;
    return () => {
      document.title = prevTitle;
    };
  }, []);

  return (
    <div className="font-body bg-bg text-text-primary min-h-screen">
      <Navbar />

      <main className="pt-32 md:pt-40">
        <div className="max-w-[820px] mx-auto px-6 md:px-10">
          <motion.div {...fadeUp} className="mb-16 md:mb-20">
            <Link
              to="/"
              className="font-ui inline-flex items-center gap-2 text-[11px] font-semibold text-white/60 uppercase tracking-[0.35em] hover:text-white transition-colors mb-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-sm"
            >
              ←︎ Home
            </Link>

            <div className="font-ui inline-flex items-center gap-3 text-[11px] font-semibold text-white/60 uppercase tracking-[0.35em] mb-6">
              <span className="w-8 h-px bg-white/30" aria-hidden />
              Journal
            </div>

            <h1 className="font-title text-4xl md:text-6xl lg:text-7xl leading-[1.05] tracking-[1px] text-[#fff6ed] mb-6">
              Recent Thoughts
            </h1>

            <p className="font-ui text-base md:text-lg font-light leading-[1.7] tracking-[0.5px] text-[#d1d5db] max-w-xl">
              Notes from building, researching, and shipping.
            </p>
          </motion.div>

          <motion.div {...fadeUp} className="flex flex-col">
            {JOURNAL_ENTRIES.map((entry) => (
              <Link
                key={entry.slug}
                to={`/journal/${entry.slug}`}
                className="group flex items-center gap-6 md:gap-10 py-8 border-b border-stroke/50 first:pt-0 last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-2xl"
              >
                <div className="w-28 h-20 md:w-56 md:h-36 flex-none rounded-2xl overflow-hidden border border-stroke bg-surface">
                  <img
                    src={entry.image}
                    alt=""
                    aria-hidden
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="font-ui flex items-center gap-3 text-[11px] font-semibold text-white/60 uppercase tracking-[0.35em] mb-3">
                    <span>{entry.date}</span>
                    <span className="w-[3px] h-[3px] rounded-full bg-white/20" />
                    <span>{entry.readTime}</span>
                  </div>
                  <h2 className="font-title text-xl md:text-3xl leading-snug text-[#fff6ed] transition-colors group-hover:text-white line-clamp-2">
                    {entry.title}
                  </h2>
                </div>

                <span
                  aria-hidden
                  className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/20 text-white/60 flex-none transition-all duration-300 group-hover:border-white group-hover:text-white group-hover:translate-x-1"
                >
                  →︎
                </span>
              </Link>
            ))}
          </motion.div>
        </div>
      </main>

      <ContactFooter />
    </div>
  );
}
