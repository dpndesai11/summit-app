import { describe, it, expect } from 'vitest';
import { groupScores, muscleLoad, levelFor, formatScore } from './heat';

const library = [{ id: '1', name: 'Bench', type: 'weight', aliases: [], muscles: { primary: ['chest'], secondary: ['triceps'] } }];
const log = (date, n, exercise = 'Bench') => ({ date, exercise, setDetails: Array(n).fill({ reps: 8, weight: 40 }) });

describe('muscleLoad', () => {
  it('counts main sets fully and helping sets as half', () => {
    const load = muscleLoad([log('2026-12-12', 4)], [], library, '2026-12-12', 7);
    expect(load.chest.score).toBe(4);
    expect(load.triceps.score).toBe(2);
    expect(load.quads.score).toBe(0);
  });
  it('keeps only the chosen window, today included', () => {
    const logs = [log('2026-12-06', 1), log('2026-12-05', 5), log('2026-12-13', 5)];
    expect(muscleLoad(logs, [], library, '2026-12-12', 7).chest.score).toBe(1);
    expect(muscleLoad(logs, [], library, '2026-12-12', 28).chest.score).toBe(6);
  });
  it('adds sets in an open session but not in one being edited', () => {
    const open = { date: '2026-12-12', exercises: { Bench: { sets: [{}, {}] } } };
    const load = muscleLoad([], [open, { ...open, recalled: {} }], library, '2026-12-12', 7);
    expect(load.chest.score).toBe(2);
  });
});

describe('levelFor', () => {
  it('steps at fixed weekly amounts', () => {
    expect([0, 0.5, 5, 10, 15, 40].map(n => levelFor(n))).toEqual([0, 1, 2, 3, 4, 4]);
    expect(levelFor(20, 4)).toBe(2);
  });
  it('words the score', () => {
    expect([formatScore(1), formatScore(2.5)]).toEqual(['1 set', '2.5 sets']);
  });
});

describe('groupScores', () => {
  it('gives eight groups, each scored by its most-worked muscle', () => {
    const groups = groupScores({ lats: { score: 6 }, traps: { score: 2 }, chest: { score: 4 } });
    expect(groups).toHaveLength(8);
    expect(groups.find(g => g.label === 'Back').score).toBe(6);
    expect(groups.find(g => g.label === 'Chest').score).toBe(4);
    expect(groups.find(g => g.label === 'Arms').score).toBe(0);
  });
});
