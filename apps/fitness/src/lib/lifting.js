// Progress numbers, built only from what is recorded for a lift: exercise, date,
// sets, reps, weight and (for holds) seconds.
import { expandLogSets, formatSetText, logType, logVolume, mondayOf } from './stats';
import { toISO } from './model';

// Monday-start weeks, oldest first, empty weeks included.
export const weeklyLifting = (logs, todayISO, weeks = 10) => {
  const [y, m, d] = mondayOf(todayISO).split('-').map(Number);
  const list = Array.from({ length: weeks }, (_, i) => ({
    weekStart: toISO(new Date(y, m - 1, d - 7 * (weeks - 1 - i))), sets: 0, reps: 0, volume: 0, days: new Set(),
  }));
  const byWeek = Object.fromEntries(list.map(w => [w.weekStart, w]));
  logs.forEach(l => {
    const wk = byWeek[mondayOf(l.date)];
    if (!wk) return;
    const sets = expandLogSets(l);
    wk.sets += sets.length;
    wk.reps += sets.reduce((a, s) => a + (Number(s.reps) || 0), 0);
    wk.volume += logVolume(l);
    if (sets.length) wk.days.add(l.date);
  });
  return list.map(({ days, ...w }) => ({ ...w, days: days.size }));
};

// The newest records across all exercises (summaries from exerciseSummaries).
export const recentRecords = (summaries, limit = 3) => summaries
  .flatMap(s => s.series.filter(p => p.isPR).map(p => ({ exercise: s.exercise, date: p.date, value: p.value, unit: p.unit })))
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, limit);

// Each day an exercise was trained, newest first, with its sets as they were logged.
export const recordedDays = (exercise, logs) => {
  const days = {};
  logs.filter(l => l.exercise === exercise).forEach(l => {
    const bodyweight = logType(l) === 'bodyweight';
    (days[l.date] = days[l.date] || []).push(...expandLogSets(l).map(s => formatSetText(s, bodyweight)));
  });
  return Object.keys(days).sort().reverse().map(date => ({ date, sets: days[date] }));
};
