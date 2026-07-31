import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getLenis } from '../lib/lenis';

// -96px matches the sections' scroll-mt-24, which covers the native fallback.
const NAV_OFFSET = -96;

export function useScrollToHash() {
  const location = useLocation();

  useEffect(() => {
    function scrollToTarget() {
      const lenis = getLenis();
      if (location.hash) {
        const el = document.getElementById(location.hash.slice(1));
        if (!el) return;
        if (lenis) lenis.scrollTo(el, { offset: NAV_OFFSET });
        else el.scrollIntoView({ behavior: 'smooth' });
      } else if (lenis) {
        lenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }

    const frame = requestAnimationFrame(scrollToTarget);

    // Re-mounting HomePage (e.g. navigating back from a sub-page) replays
    // its loading-screen intro and Hero's entrance timeline, both of which
    // can interrupt an in-flight Lenis scroll started right on mount. That
    // sequence finishes around ~2.6s, so this retry re-asserts the target
    // once it's done — a no-op if the first attempt already landed. Scoped
    // to "/" since other routes have no such intro to fight; applying it
    // everywhere used to snap the journal pages back to top if the user
    // scrolled within that window.
    const retry =
      location.pathname === '/' ? setTimeout(scrollToTarget, 2900) : undefined;

    return () => {
      cancelAnimationFrame(frame);
      if (retry) clearTimeout(retry);
    };
  }, [location.pathname, location.hash]);
}
