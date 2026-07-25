/** Spotlight radius as a fraction of the target element's computed font-size. */
export const SPOTLIGHT_RADIUS_RATIO = 0.55;

export function getSpotlightRadius(el: HTMLElement): number {
  const fontSize = parseFloat(getComputedStyle(el).fontSize);
  return fontSize * SPOTLIGHT_RADIUS_RATIO;
}

/**
 * Canvas 2D fillStyle doesn't resolve CSS custom properties, so HSL design
 * tokens (defined as bare "H S% L%" triples in index.css) must be read via
 * getComputedStyle and wrapped into a literal hsl() string before use.
 */
export function resolveColorToken(cssVarName: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(cssVarName).trim();
  return `hsl(${value})`;
}
