// Tuning constants for the stage section. Every number the original
// single-file prototype hardcoded lives here so the engine module and the
// React overlay read from one source.

// Section height lives in stage.css (`.stage-section`), so each breakpoint
// can pick its own — phones get a much shorter run. Chapter `range`s below
// are proportions of the section, so they re-time themselves automatically.

/** Trimmed on small screens, where the shader is the expensive part. */
export const SPARK_COUNT = 450;
export const SPARK_COUNT_SMALL = 220;

/** Above this width we render at full DPR; below it the fullscreen fragment
 *  shader costs more than the sharpness is worth. */
export const SMALL_SCREEN_PX = 640;

/** Inertia. Scroll is the heavy one — the backdrop keeps drifting after you
 *  stop, which is most of the "slow and luxurious" feel. */
export const LERP = {
  scroll: 0.025,
  mouse: 0.05,
  cursor: 0.2,
};

/** The camera no longer circles a statue, but it still moves the spark field
 *  in world space, so the orbit remains what gives the backdrop its depth. */
export const CAMERA = {
  fov: 50,
  near: 0.1,
  far: 100,
  start: [0, 0.2, 3.0] as const,
  baseRadius: 4.2,
  radiusDip: 0.6,
  baseHeight: 0.35,
  heightRise: 0.8,
  /** How far into the section the framing finishes sliding back to centre. */
  framingEase: 0.28,
  lookAtXOffset: -0.9,
  lookAtY: -0.15,
  followLerp: 0.025,
};

/** The portfolio sections, retold as chapters of the pinned stage.
 *  `id` doubles as the in-page anchor the navbar links to. */
export type ChapterId = 'work' | 'journal' | 'explorations' | 'contact';

export interface Chapter {
  id: ChapterId;
  eyebrow: string;
  /** `\n` marks a line break; rendered one character at a time. */
  title: string;
  blurb: string;
  /** Omitted where the chapter has nothing to link out to. */
  cta?: { label: string; href: string };
  /** Progress window in which the chapter holds its revealed state. */
  range: [number, number];
  /** Where the rail link — and the chapter's anchor — sits. */
  target: number;
  /** Short label for the story rail. */
  label: string;
}

const GITHUB = 'https://github.com/edwardmagongo';
const LINKEDIN = 'https://www.linkedin.com/in/edward-magongo';

// Timing note: chapter windows are read against the *smoothed* progress, which
// trails raw scroll by roughly 0.67s (LERP.scroll). So every window has to open
// early enough that the lag doesn't eat its dwell time — and the last one has
// to open earliest, because once raw hits 1.0 the stage unpins and slides away
// with no runway left. Hence the deliberate tail: `stats` opens at 0.72 and
// runs past 1.0, so it is fully on screen well before the section releases.
export const CHAPTERS: Chapter[] = [
  {
    id: 'work',
    label: 'Work',
    eyebrow: 'Selected Work',
    title: 'Featured \nProjects',
    blurb: "A selection of projects I've worked on, from concept to launch.",
    cta: { label: 'View all work', href: LINKEDIN },
    range: [-0.05, 0.2],
    target: 0.08,
  },
  {
    id: 'journal',
    label: 'Journal',
    eyebrow: 'Journal',
    title: 'Recent \nThoughts',
    blurb: 'Notes from building, researching, and shipping.',
    cta: { label: 'View all', href: '/journal' },
    range: [0.26, 0.44],
    target: 0.34,
  },
  {
    id: 'explorations',
    label: 'Explorations',
    eyebrow: 'Explorations',
    title: 'Visual \nPlayground',
    blurb: 'Sketches, prototypes, and experiments from along the way.',
    cta: { label: 'View on GitHub', href: GITHUB },
    range: [0.5, 0.66],
    target: 0.57,
  },
  {
    id: 'contact',
    label: 'Contact',
    eyebrow: 'Get in touch',
    title: 'Let’s Build \nSomething',
    blurb: 'Open to research collaborations, product work, and the occasional long shot.',
    range: [0.72, 1.1],
    target: 0.82,
  },
];

/** Shown beneath the contact form in the closing chapter. */
export const SOCIAL_LINKS: { label: string; href: string }[] = [
  { label: 'GitHub', href: GITHUB },
  { label: 'LinkedIn', href: '#' },
  { label: 'Twitter', href: '#' },
];

/** Per-character stagger on the title blur-up, in seconds. */
export const CHAR_STAGGER = 0.035;
