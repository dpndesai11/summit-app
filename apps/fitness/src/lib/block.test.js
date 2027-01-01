import { describe, it, expect } from 'vitest';
import { copyWeek, blockMondays, currentBlock, holdWeek, moveSession, pendingCheck, saveSession, usesOf } from './block';

const block = { start: '2027-01-01', end: '2027-02-11', progressWeeks: ['2027-01-18'], checks: {} };
const week = (thu, fri) => ({ Thursday: [thu], Friday: fri ? [fri] : [] });
const ladder = ['2027-01-11', '2027-01-18', '2027-01-25'];
const plans = { '2027-01-11': week('R1', 'L1'), '2027-01-18': week('R2', 'L2'), '2027-01-25': week('R3', 'L3') };

describe('block', () => {
  it('picks the running block and lists its weeks', () => {
    const old = { start: '2026-11-16', end: '2026-12-31' };
    expect(currentBlock([old, block], '2027-01-05')).toBe(block);
    expect(currentBlock([block, old], '2026-12-01')).toBe(old);
    expect(blockMondays(block)).toHaveLength(7);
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
  it('edits one date by copying a shared workout, or all dates in place', () => {
    const templates = [{ id: 1, name: 'Upper', exercises: [] }];
    const weekPlans = { '2027-01-11': { Saturday: ['Upper'] }, '2027-01-18': { Saturday: ['Upper'] } };
    const mondays = ['2027-01-11', '2027-01-18'];
    const args = { templates, weekPlans, mondays, monday: '2027-01-18', day: 'Saturday', name: 'Upper', exercises: [{ name: 'Row' }] };
    const one = saveSession({ ...args, scope: 'one', id: 2 });
    expect(one.weekPlans['2027-01-18'].Saturday).toEqual(['Upper 2']);
    expect(one.weekPlans['2027-01-11'].Saturday).toEqual(['Upper']);
    expect(one.templates[0].exercises).toEqual([]);
    const all = saveSession({ ...args, scope: 'all' });
    expect(all.templates[0].exercises).toHaveLength(1);
    expect(usesOf(all.weekPlans, mondays, 'Upper')).toBe(2);
  });
  it('moves a session between dates', () => {
    const next = moveSession(plans, m => plans[m], { monday: '2027-01-11', day: 'Friday' }, { monday: '2027-01-18', day: 'Saturday' }, 'L1');
    expect(next['2027-01-11'].Friday).toEqual([]);
    expect(next['2027-01-18'].Saturday).toEqual(['L1']);
  });
});

describe('copyWeek', () => {
  it('gives the chosen weeks the same sessions and leaves the others alone', () => {
    const plans = { a: { Monday: ['Run'] }, c: { Monday: ['Swim'] } };
    const next = copyWeek(plans, (m) => plans[m], 'a', ['b']);
    expect(next.b).toEqual({ Monday: ['Run'] });
    expect(next.c).toEqual({ Monday: ['Swim'] });
    expect(plans.b).toBeUndefined();
  });
});
