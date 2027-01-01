import { describe, it, expect } from 'vitest';
import { currentBlock, holdWeek, pendingCheck } from './block';

const block = { start: '2027-01-01', end: '2027-02-11', progressWeeks: ['2027-01-18'], checks: {} };
const week = (thu, fri) => ({ Thursday: [thu], Friday: fri ? [fri] : [] });
const ladder = ['2027-01-11', '2027-01-18', '2027-01-25'];
const plans = { '2027-01-11': week('R1', 'L1'), '2027-01-18': week('R2', 'L2'), '2027-01-25': week('R3', 'L3') };

describe('block', () => {
  it('picks the running block', () => {
    const old = { start: '2026-11-16', end: '2026-12-31' };
    expect(currentBlock([old, block], '2027-01-05')).toBe(block);
    expect(currentBlock([block, old], '2026-12-01')).toBe(old);
  });
  it('asks only on progression weeks, until answered', () => {
    expect(pendingCheck(block, '2027-01-21')).toBe('2027-01-18');
    expect(pendingCheck(block, '2027-01-14')).toBe(null);
    expect(pendingCheck({ ...block, checks: { '2027-01-18': 'progress' } }, '2027-01-21')).toBe(null);
  });
  it('repeating a week delays every later step by one', () => {
    const next = holdWeek(plans, ladder, '2027-01-18');
    expect(ladder.map(m => next[m].Friday[0])).toEqual(['L1', 'L1', 'L2']);
    expect(ladder.map(m => next[m].Thursday[0])).toEqual(['R1', 'R1', 'R2']);
    expect(plans['2027-01-18'].Friday).toEqual(['L2']);
  });
});
