import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { ACCENTS, DEFAULT_ACCENT, normalizeAccent, readAccent } from './fitnessAccent';

const css = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('fitness accent', () => {
  it('has light and dark styles for every colour, in the app and in the shared theme', () => {
    const app = css('../../fitness/src/index.css');
    const shared = css('./theme.css');
    ACCENTS.filter(a => a.id !== DEFAULT_ACCENT).forEach(({ id }) => {
      expect(app).toContain(`html[data-accent="${id}"]`);
      expect(app).toContain(`html.dark[data-accent="${id}"]`);
      expect(shared).toContain(`html[data-fitness="${id}"]`);
      expect(shared).toContain(`html.dark[data-fitness="${id}"]`);
    });
  });
  it('keeps a known accent and falls back to the default otherwise', () => {
    expect(normalizeAccent('red')).toBe('red');
    expect(normalizeAccent('beige')).toBe(DEFAULT_ACCENT);
    expect(normalizeAccent(null)).toBe(DEFAULT_ACCENT);
  });
  it('keeps the first four colours, so anything already saved still works, and adds the later ones', () => {
    expect(ACCENTS.map(a => a.id)).toEqual(['volt', 'red', 'orange', 'pink', 'blue', 'ice', 'teal', 'emerald', 'gold', 'purple', 'stark', 'mono']);
    ACCENTS.forEach(a => { expect(a.light).toMatch(/^#/); expect(a.dark).toMatch(/^#/); });
  });
  it('reads the default when storage is unavailable', () => {
    expect(readAccent()).toBe(DEFAULT_ACCENT);
  });
});
