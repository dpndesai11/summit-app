import { mondayOf } from './stats';
import { shiftISO } from './training';
import { dayList } from './model';

// A training block: { id, name, start, end, rules: [], progressWeeks: [Monday],
// ladderWeeks: [Monday], checks: { Monday: 'progress' | 'repeat' }, checkQuestion }.
// Everything here is about the *plan*. Logged history is never read or written.

// The block running today, else the next one coming, else the last one.
export const currentBlock = (blocks, todayISO) => {
  const sorted = [...(blocks || [])].sort((a, b) => (a.start < b.start ? -1 : 1));
  return sorted.find(b => b.start <= todayISO && todayISO <= b.end)
    || sorted.find(b => b.start > todayISO)
    || sorted[sorted.length - 1] || null;
};

// This week's Monday when it still needs a "progress or repeat?" answer.
export const pendingCheck = (block, todayISO) => {
  if (!block || todayISO > block.end) return null;
  const monday = mondayOf(todayISO);
  return (block.progressWeeks || []).includes(monday) && !block.checks?.[monday] ? monday : null;
};

// Repeat last week: this week takes last week's sessions on the progression days,
// and every later progression week moves one step back. Dates don't move.
export const holdWeek = (weekPlans, ladderWeeks, monday, days = ['Thursday', 'Friday']) => {
  const at = ladderWeeks.indexOf(monday);
  if (at < 1) return weekPlans;
  const next = { ...weekPlans };
  days.forEach(day => {
    for (let i = ladderWeeks.length - 1; i >= at; i--) {
      const from = weekPlans[ladderWeeks[i - 1]];
      if (!dayList(from?.[day]).length || !dayList(weekPlans[ladderWeeks[i]]?.[day]).length) continue;
      next[ladderWeeks[i]] = { ...next[ladderWeeks[i]], [day]: dayList(from[day]) };
    }
  });
  return next;
};
