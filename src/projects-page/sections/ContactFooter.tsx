import { motion } from 'framer-motion';
import ContactForm from '../components/ContactForm';
import { SOCIAL_LINKS } from '../stage/constants';
import { PROFILE } from '../data/profile';
import { fadeUp } from '../../lib/motion';

export default function ContactFooter() {
  return (
    <footer className="relative bg-bg pt-16 md:pt-20 pb-8 md:pb-12 font-body">
      <motion.div
        {...fadeUp}
        className="max-w-[720px] mx-auto px-6 md:px-10 lg:px-16 mb-16 md:mb-20"
      >
        <span className="block text-xs text-muted uppercase tracking-[0.3em] mb-6 text-center">
          Get in touch
        </span>
        <ContactForm />
      </motion.div>

      <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16 flex flex-col sm:flex-row items-center justify-between gap-6 pt-6 border-t border-stroke/50">
        <div className="flex items-center gap-6">
          {SOCIAL_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted hover:text-text-primary transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-sm text-muted">Available for projects</span>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16 pt-6 text-center">
        <span className="text-xs text-muted">
          © {new Date().getFullYear()} {PROFILE.name}. All rights reserved.
        </span>
      </div>
    </footer>
  );
}
