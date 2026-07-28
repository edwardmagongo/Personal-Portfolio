import { useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import LoadingScreen from '../projects-page/components/LoadingScreen';
import Hero from '../projects-page/sections/Hero';
import RingCursor from '../projects-page/components/RingCursor';
import StageSection from '../projects-page/stage/StageSection';

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(true);
  const nameRef = useRef<HTMLHeadingElement>(null);

  return (
    <div className="font-body bg-bg text-text-primary">
      <AnimatePresence>
        {isLoading && <LoadingScreen onComplete={() => setIsLoading(false)} />}
      </AnimatePresence>
      <Hero started={!isLoading} nameRef={nameRef} />
      {/* One cursor for the whole page: the hero now gets the same double
          ring the stage chapters draw, instead of the old filled dot. */}
      <RingCursor nameRef={nameRef} />
      {/* Work, Journal, Explorations and the closing contact/footer all play
          as chapters over the pinned bronze stage rather than as standalone
          sections — the page ends when the stage does. */}
      <StageSection />
    </div>
  );
}
