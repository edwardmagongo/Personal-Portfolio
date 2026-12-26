import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PROFILE } from '../projects-page/data/profile';
import { useActiveSection } from '../hooks/useActiveSection';

interface NavLink {
  label: string;
  pathname: string;
  hash?: string;
  section: string;
}

const NAV_LINKS: NavLink[] = [
  { label: 'Home', pathname: '/', section: 'hero' },
  { label: 'Work', pathname: '/', hash: 'work', section: 'work' },
  { label: 'Journal', pathname: '/', hash: 'journal', section: 'journal' },
  { label: 'Explorations', pathname: '/', hash: 'explorations', section: 'explorations' },
];

const SECTION_IDS = NAV_LINKS.map((link) => link.section);

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const activeSection = useActiveSection(SECTION_IDS);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 100);
    onScroll(); // the page can mount already scrolled (reload, back navigation)
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    // Full-width editorial bar: wordmark left, dotted nav centre, pill right.
    // A backdrop only once scrolled, so it sits directly on the hero at rest.
    <nav
      className={`fixed top-0 left-0 right-0 z-50 font-ui transition-colors duration-300 ${
        scrolled ? 'bg-bg/70 backdrop-blur-md' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3 md:gap-4 px-4 sm:px-6 md:px-[60px] py-5">
        <Link
          to="/"
          className="text-[14px] font-semibold uppercase tracking-[0.35em] text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          {PROFILE.initials}
        </Link>

        {/* Desktop only: four links plus separators no longer fit phones
            without a hamburger menu, so the row is hidden below `md`. */}
        <div className="hidden md:flex items-center gap-4 md:gap-6">
          {NAV_LINKS.map((link, index) => {
            const isActive = activeSection === link.section;
            return (
              <Fragment key={link.label}>
                {index > 0 && (
                  <span
                    aria-hidden
                    className="block w-[3px] h-[3px] rounded-full bg-white/20"
                  />
                )}
                <Link
                  to={link.hash ? `${link.pathname}#${link.hash}` : link.pathname}
                  className={`text-[10px] font-medium uppercase tracking-[0.2em] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                    isActive ? 'text-white' : 'text-white/50 hover:text-white'
                  }`}
                >
                  {link.label}
                </Link>
              </Fragment>
            );
          })}
        </div>

        <Link
          to="/#contact"
          className="group inline-flex shrink-0 items-center gap-2 rounded-[20px] bg-white px-4 sm:px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-black transition-[transform,background] duration-300 hover:scale-105 hover:bg-[#f0f0f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Say hi
          <span
            aria-hidden
            className="inline-block w-[6px] h-[6px] rounded-full border border-black bg-transparent"
          />
        </Link>
      </div>
    </nav>
  );
}
