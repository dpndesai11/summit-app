import { mondayOf } from './stats';
import { shiftISO } from './training';
import { DAYS, dayList } from './model';

// A training block: { id, name, start, end, rules: [], progressWeeks: [Monday],
// ladderWeeks: [Monday], checks: { Monday: 'progress' | 'repeat' }, checkQuestion }.
// Everything here is about the *plan*. Logged history is never read or written.

export const dayDate = (monday, day) => shiftISO(monday, DAYS.indexOf(day));

// The block running today, else the next one coming, else the last one.
export const currentBlock = (blocks, todayISO) => {
  const sorted = [...(blocks || [])].sort((a, b) => (a.start < b.start ? -1 : 1));
  return sorted.find(b => b.start <= todayISO && todayISO <= b.end)
    || sorted.find(b => b.start > todayISO)
    || sorted[sorted.length - 1] || null;
};

export const blockMondays = (block) => {
  const out = [];
  for (let m = mondayOf(block.start); m <= block.end; m = shiftISO(m, 7)) out.push(m);
  return out;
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

// How many dated sessions in the block use a workout.
export const usesOf = (weekPlans, mondays, name) => mondays.reduce(
  (n, m) => n + DAYS.filter(d => dayList(weekPlans[m]?.[d]).includes(name)).length, 0
);

export const uniqueName = (templates, wanted) => {
  const taken = new Set(templates.map(t => t.name));
  if (!taken.has(wanted)) return wanted;
  let i = 2;
  while (taken.has(`${wanted} ${i}`)) i += 1;
  return `${wanted} ${i}`;
};

// Save an edited session. 'all' changes the workout everywhere it is used; 'one'
// gives this date its own copy when other dates share it.
export const saveSession = ({ templates, weekPlans, mondays, monday, day, name, exercises, scope, id = Date.now() }) => {
  const shared = usesOf(weekPlans, mondays, name) > 1;
  if (scope === 'all' || !shared) {
    return { templates: templates.map(t => (t.name === name ? { ...t, exercises } : t)), weekPlans, name };
  }
  const copy = uniqueName(templates, name);
  return {
    templates: [...templates, { id, name: copy, exercises }],
    weekPlans: {
      ...weekPlans,
      [monday]: { ...weekPlans[monday], [day]: dayList(weekPlans[monday]?.[day]).map(n => (n === name ? copy : n)) },
    },
    name: copy,
  };
};

const withDay = (plan, day, names) => ({ ...plan, [day]: names });

export const addSession = (plan, day, name) => (
  dayList(plan?.[day]).includes(name) ? plan : withDay(plan, day, [...dayList(plan?.[day]), name])
);
export const removeSession = (plan, day, name) => withDay(plan, day, dayList(plan?.[day]).filter(n => n !== name));

// Move a session to another date (any week in the block).
export const moveSession = (weekPlans, planFor, from, to, name) => {
  if (from.monday === to.monday && from.day === to.day) return weekPlans;
  const next = { ...weekPlans, [from.monday]: removeSession(planFor(from.monday), from.day, name) };
  next[to.monday] = addSession(next[to.monday] || planFor(to.monday), to.day, name);
  return next;
};

// Give each of the chosen weeks the same sessions as `from`.
export const copyWeek = (weekPlans, planFor, from, targets) => {
  const source = planFor(from);
  return targets.reduce((next, monday) => ({ ...next, [monday]: { ...source } }), { ...weekPlans });
};
