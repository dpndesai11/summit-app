import { MUSCLES, muscleInfo } from './muscles';
import { findEntry } from './library';
import { logSetCount } from './stats';
import { toISO } from './model';

// How much each muscle has been trained, for the heat map on Today. A set counts 1
// for each main muscle of its exercise and half for each helping muscle. Only
// lifting and bodyweight sets count; cardio has no sets.

export const RANGES = [
  { id: 'week', label: '7 days', days: 7, weeks: 1 },
  { id: 'month', label: '4 weeks', days: 28, weeks: 4 },
];

// Weekly sets needed for each shade above "none". Fixed, not relative to your
// hardest-worked muscle, so a colour always means the same amount of work.
export const STEPS = [0, 5, 10, 15];

export const levelFor = (score, weeks = 1) => {
  if (!(score > 0)) return 0;
  const perWeek = score / weeks;
  return STEPS.filter(min => perWeek >= min).length;
};

const daysBack = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(y, m - 1, d - n));
};

// `sessions` adds the sets of workouts still in progress, so the map moves as you
// log. A recalled session is skipped: its saved logs are already counted.
export const muscleLoad = (strengthLogs, sessions, library, todayISO, days) => {
  const from = daysBack(todayISO, days - 1);
  const inRange = (date) => date >= from && date <= todayISO;
  const load = Object.fromEntries(MUSCLES.map(m => [m.id, { score: 0, exercises: {} }]));

  const add = (raw, sets) => {
    if (!(sets > 0)) return;
    const entry = findEntry(library, raw) || { name: raw };
    if (entry.type === 'cardio') return;
    const info = muscleInfo(entry);
    [[info.primary, 1], [info.secondary, 0.5]].forEach(([ids, weight]) => ids.forEach(id => {
      if (!load[id]) return;
      load[id].score += sets * weight;
      load[id].exercises[entry.name] = (load[id].exercises[entry.name] || 0) + sets;
    }));
  };

  strengthLogs.filter(l => inRange(l.date)).forEach(l => add(l.exercise, logSetCount(l)));
  sessions.filter(s => inRange(s.date) && !s.recalled).forEach(s => {
    Object.entries(s.exercises || {}).forEach(([name, ex]) => add(name, ex.sets?.length || 0));
  });
  return load;
};

export const formatScore = (n) => `${Number.isInteger(n) ? n : n.toFixed(1)} ${n === 1 ? 'set' : 'sets'}`;

// The eight points of the octagon, clockwise from the top. A group scores what
// its most-worked muscle scored, so it agrees with the shading on the body.
export const GROUPS = [
  { label: 'Chest', muscles: ['chest'] },
  { label: 'Shoulders', muscles: ['shoulders', 'reardelts'] },
  { label: 'Arms', muscles: ['biceps', 'triceps', 'forearms'] },
  { label: 'Core', muscles: ['abs', 'obliques'] },
  { label: 'Hams', muscles: ['hamstrings', 'calves'] },
  { label: 'Quads', muscles: ['quads'] },
  { label: 'Glutes', muscles: ['glutes', 'hips'] },
  { label: 'Back', muscles: ['lats', 'midback', 'traps', 'lowback'] },
];

export const groupScores = (load) => GROUPS.map(g => ({
  label: g.label, score: Math.max(0, ...g.muscles.map(m => load[m]?.score || 0)),
}));
