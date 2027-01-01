import { describe, it, expect } from 'vitest';
import { recentRecords, recordedDays, weeklyLifting } from './lifting';

const logs = [
  { exercise: 'Bench press', date: '2027-01-05', type: 'weight', setDetails: [{ reps: 5, weight: 60 }, { reps: 5, weight: 60 }] },
  { exercise: 'Push Ups', date: '2027-01-12', type: 'bodyweight', setDetails: [{ reps: 12, weight: 0 }] },
];

describe('lifting progress', () => {
  it('adds up sets, reps, kilograms and days for each week', () => {
    const [last, now] = weeklyLifting(logs, '2027-01-13', 2);
    expect(last).toMatchObject({ weekStart: '2027-01-04', sets: 2, reps: 10, volume: 600, days: 1 });
    expect(now).toMatchObject({ weekStart: '2027-01-11', sets: 1, reps: 12, volume: 0, days: 1 });
  });
  it('lists the newest records first', () => {
    const summaries = [
      { exercise: 'A', series: [{ date: '2027-01-01', value: 1, isPR: false }, { date: '2027-01-02', value: 2, isPR: true }] },
      { exercise: 'B', series: [{ date: '2027-01-03', value: 5, isPR: true }] },
    ];
    expect(recentRecords(summaries).map(r => r.exercise)).toEqual(['B', 'A']);
  });
  it('shows the sets as they were logged', () => {
    expect(recordedDays('Bench press', logs)).toEqual([{ date: '2027-01-05', sets: ['60kg × 5', '60kg × 5'] }]);
  });
});
