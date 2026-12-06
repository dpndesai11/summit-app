import { cleanLabel, matchKey } from './library';

// Which muscles each exercise works, so a session can be built around a target
// (a pull day, a chest day, legs...). Muscles live on a library entry as
//   muscles: { primary: [id], secondary: [id] }
// An entry nobody has tagged is guessed from its name (inferMuscles), at read time
// only: nothing is written to your data until you edit an exercise's muscles.

export const MUSCLES = [
  { id: 'chest', label: 'Chest' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'reardelts', label: 'Rear delts' },
  { id: 'traps', label: 'Traps' },
  { id: 'lats', label: 'Lats' },
  { id: 'midback', label: 'Mid back' },
  { id: 'lowback', label: 'Lower back' },
  { id: 'biceps', label: 'Biceps' },
  { id: 'triceps', label: 'Triceps' },
  { id: 'forearms', label: 'Forearms' },
  { id: 'abs', label: 'Abs' },
  { id: 'obliques', label: 'Obliques' },
  { id: 'glutes', label: 'Glutes' },
  { id: 'quads', label: 'Quads' },
  { id: 'hamstrings', label: 'Hamstrings' },
  { id: 'hips', label: 'Hips' },
  { id: 'calves', label: 'Calves' },
];
export const MUSCLE_LABEL = Object.fromEntries(MUSCLES.map(m => [m.id, m.label]));

// What you'd say you're training today. A drill matches a target when its main
// muscles include one of the target's muscles.
export const FOCUSES = [
  { id: 'pull', label: 'Pull', muscles: ['lats', 'midback', 'reardelts', 'biceps', 'traps'] },
  { id: 'push', label: 'Push', muscles: ['chest', 'shoulders', 'triceps'] },
  { id: 'chest', label: 'Chest', muscles: ['chest'] },
  { id: 'back', label: 'Back', muscles: ['lats', 'midback', 'traps', 'lowback'] },
  { id: 'shoulders', label: 'Shoulders', muscles: ['shoulders', 'reardelts'] },
  { id: 'arms', label: 'Arms', muscles: ['biceps', 'triceps', 'forearms'] },
  { id: 'legs', label: 'Legs', muscles: ['quads', 'hamstrings', 'glutes', 'calves', 'hips'] },
  { id: 'glutes', label: 'Glutes', muscles: ['glutes', 'hips'] },
  { id: 'core', label: 'Core', muscles: ['abs', 'obliques', 'lowback'] },
];
export const FOCUS_BY_ID = Object.fromEntries(FOCUSES.map(f => [f.id, f]));

const m = (primary, secondary = []) => ({ primary, secondary });

// First matching rule wins, so the specific ones come first.
const RULES = [
  [/stretch|rocks|circles|child|figure-?4|90\/90|doorway|thoracic|deep squat hold/, null],
  [/leg curl|hamstring curl/, m(['hamstrings'], ['calves'])],
  [/leg extension/, m(['quads'])],
  [/leg raise|hanging|knee raise/, m(['abs'], ['hips'])],
  [/side plank|woodchop|pallof|russian twist|oblique/, m(['obliques'], ['abs'])],
  [/plank|crunch|dead ?bug|sit[- ]?ups?|ab wheel|rollout|\babs?\b/, m(['abs'], ['obliques'])],
  [/bird-?dog|back extension|hyperextension|good morning/, m(['lowback'], ['glutes', 'hamstrings'])],
  [/trap bar|trap deadlift|romanian|\brdl\b|deadlift/, m(['hamstrings', 'glutes', 'lowback'], ['quads', 'traps', 'forearms'])],
  [/power clean|clean|snatch/, m(['glutes', 'hamstrings', 'traps'], ['quads', 'shoulders', 'forearms'])],
  [/hip thrust|glute bridge|hip hitch|bridge/, m(['glutes'], ['hamstrings'])],
  [/abduction|adduction|hip flexor|fire hydrant/, m(['hips'], ['glutes'])],
  [/calf|ankle|heel raise/, m(['calves'])],
  [/split squat|lunge|step-?up|squat|leg press|wall sit|wall hold|sit-to-stand|balance/, m(['quads'], ['glutes', 'hamstrings'])],
  [/farmer|carry|grip|hang\b/, m(['forearms', 'traps'], ['abs'])],
  [/shrug/, m(['traps'], ['forearms'])],
  [/face pull|rear delt|reverse fly|pull-?apart|external rotation/, m(['reardelts'], ['midback', 'traps'])],
  [/lateral raise|front raise|upright row/, m(['shoulders'], ['traps'])],
  [/overhead press|shoulder press|military|landmine press|arnold|pike push/, m(['shoulders'], ['triceps', 'chest'])],
  [/triceps|tricep|pushdown|skull|dip\b|kickback|overhead extension/, m(['triceps'], ['chest'])],
  [/curl/, m(['biceps'], ['forearms'])],
  [/pulldown|pull[- ]?ups?|chin[- ]?ups?|straight-arm|\blat\b/, m(['lats'], ['biceps', 'midback'])],
  [/row/, m(['midback', 'lats'], ['biceps', 'reardelts'])],
  [/bench|chest press|push[- ]?ups?|fly|pec deck|incline|decline|press/, m(['chest'], ['shoulders', 'triceps'])],
  [/stability|test/, null],
];

// A best guess from the name alone; null when there's nothing to go on.
export const inferMuscles = (name) => {
  const label = cleanLabel(name).toLowerCase();
  for (const [re, result] of RULES) {
    if (re.test(label)) return result;
  }
  return null;
};

const empty = { primary: [], secondary: [] };

// What an entry works: its own tags if it has them, else the guess from its name.
export const muscleInfo = (entry) => {
  if (entry?.muscles && (entry.muscles.primary || entry.muscles.secondary)) {
    return { primary: [...(entry.muscles.primary || [])], secondary: [...(entry.muscles.secondary || [])] };
  }
  return inferMuscles(entry?.name) || empty;
};
export const isTagged = (entry) => Boolean(entry?.muscles);

// Tap a muscle in the editor: not worked -> main -> helper -> not worked.
export const cycleMuscle = (info, id) => {
  if (info.primary.includes(id)) return { primary: info.primary.filter(x => x !== id), secondary: [...info.secondary, id] };
  if (info.secondary.includes(id)) return { primary: info.primary, secondary: info.secondary.filter(x => x !== id) };
  return { primary: [...info.primary, id], secondary: info.secondary };
};

export const matchesFocus = (info, focusId) => {
  const focus = FOCUS_BY_ID[focusId];
  return Boolean(focus) && info.primary.some(id => focus.muscles.includes(id));
};

// Library entries (cardio excluded) that train a target, best matches first
// (more of the exercise's main muscles inside the target ranks higher).
export const exercisesForFocus = (library, focusId) => {
  const focus = FOCUS_BY_ID[focusId];
  if (!focus) return [];
  return library
    .map(entry => ({ entry, info: muscleInfo(entry) }))
    .filter(x => x.entry.type !== 'cardio' && matchesFocus(x.info, focusId))
    .map(x => ({ ...x, score: x.info.primary.filter(id => focus.muscles.includes(id)).length / x.info.primary.length }))
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    .map(x => x.entry);
};

// How a whole workout loads each muscle: counts of exercises that work it as a main
// or a helping muscle. Drives the body diagram on the workout.
export const workoutMuscles = (exercises, library) => {
  const load = {};
  exercises.forEach(ex => {
    const entry = library.find(e => e.name === ex.name) || { name: ex.name };
    const info = muscleInfo(entry);
    info.primary.forEach(id => { load[id] = { ...(load[id] || { primary: 0, secondary: 0 }), primary: (load[id]?.primary || 0) + 1 }; });
    info.secondary.forEach(id => { load[id] = { ...(load[id] || { primary: 0, secondary: 0 }), secondary: (load[id]?.secondary || 0) + 1 }; });
  });
  return load;
};

// A starter catalogue of common drills, so a target has something to offer even
// before your library does. Adding one copies its muscles into the library entry.
const c = (name, type, primary, secondary = []) => ({ name, type, muscles: { primary, secondary } });
export const CATALOGUE = [
  c('Pull-up', 'bodyweight', ['lats'], ['biceps', 'midback']),
  c('Chin-up', 'bodyweight', ['lats', 'biceps'], ['midback']),
  c('Lat pulldown', 'weight', ['lats'], ['biceps', 'midback']),
  c('Barbell row', 'weight', ['midback', 'lats'], ['biceps', 'reardelts', 'lowback']),
  c('Single-arm dumbbell row', 'weight', ['lats', 'midback'], ['biceps']),
  c('Seated cable row', 'weight', ['midback'], ['lats', 'biceps']),
  c('T-bar row', 'weight', ['midback', 'lats'], ['biceps']),
  c('Inverted row', 'bodyweight', ['midback'], ['lats', 'biceps']),
  c('Straight-arm pulldown', 'weight', ['lats']),
  c('Face pull', 'weight', ['reardelts'], ['midback', 'traps']),
  c('Reverse fly', 'weight', ['reardelts'], ['midback']),
  c('Dumbbell shrug', 'weight', ['traps'], ['forearms']),
  c('Barbell curl', 'weight', ['biceps'], ['forearms']),
  c('Hammer curl', 'weight', ['biceps', 'forearms']),
  c('Incline dumbbell curl', 'weight', ['biceps']),
  c('Barbell bench press', 'weight', ['chest'], ['shoulders', 'triceps']),
  c('Dumbbell bench press', 'weight', ['chest'], ['shoulders', 'triceps']),
  c('Incline dumbbell press', 'weight', ['chest', 'shoulders'], ['triceps']),
  c('Push-up', 'bodyweight', ['chest'], ['triceps', 'shoulders']),
  c('Cable fly', 'weight', ['chest']),
  c('Chest dip', 'bodyweight', ['chest', 'triceps'], ['shoulders']),
  c('Overhead press', 'weight', ['shoulders'], ['triceps', 'traps']),
  c('Dumbbell lateral raise', 'weight', ['shoulders']),
  c('Arnold press', 'weight', ['shoulders'], ['triceps']),
  c('Pike push-up', 'bodyweight', ['shoulders'], ['triceps', 'chest']),
  c('Triceps pushdown', 'weight', ['triceps']),
  c('Overhead triceps extension', 'weight', ['triceps']),
  c('Skull crusher', 'weight', ['triceps']),
  c('Close-grip bench press', 'weight', ['triceps', 'chest'], ['shoulders']),
  c('Back squat', 'weight', ['quads', 'glutes'], ['hamstrings', 'lowback']),
  c('Front squat', 'weight', ['quads'], ['glutes', 'abs']),
  c('Goblet squat', 'weight', ['quads', 'glutes'], ['abs']),
  c('Leg press', 'weight', ['quads', 'glutes'], ['hamstrings']),
  c('Walking lunge', 'weight', ['quads', 'glutes'], ['hamstrings']),
  c('Bulgarian split squat', 'weight', ['quads', 'glutes'], ['hamstrings']),
  c('Step-ups', 'bodyweight', ['quads', 'glutes'], ['hamstrings']),
  c('Romanian deadlift', 'weight', ['hamstrings', 'glutes'], ['lowback', 'forearms']),
  c('Trap bar deadlift', 'weight', ['quads', 'glutes', 'hamstrings'], ['lowback', 'traps', 'forearms']),
  c('Hip thrust', 'weight', ['glutes'], ['hamstrings']),
  c('Leg curl', 'weight', ['hamstrings'], ['calves']),
  c('Leg extension', 'weight', ['quads']),
  c('Standing calf raise', 'weight', ['calves']),
  c('Seated calf raise', 'weight', ['calves']),
  c('Hip abduction', 'bodyweight', ['hips'], ['glutes']),
  c('Plank', 'bodyweight', ['abs'], ['obliques']),
  c('Side plank', 'bodyweight', ['obliques'], ['abs', 'hips']),
  c('Hanging leg raise', 'bodyweight', ['abs'], ['hips', 'forearms']),
  c('Cable crunch', 'weight', ['abs']),
  c('Ab wheel rollout', 'bodyweight', ['abs'], ['lats', 'shoulders']),
  c('Pallof press', 'weight', ['obliques'], ['abs']),
  c('Russian twist', 'bodyweight', ['obliques'], ['abs']),
  c('Dead bug', 'bodyweight', ['abs']),
  c('Bird-dog', 'bodyweight', ['lowback', 'glutes'], ['abs', 'shoulders']),
  c('Back extension', 'bodyweight', ['lowback'], ['glutes', 'hamstrings']),
  c("Farmer's carry", 'weight', ['forearms', 'traps'], ['abs']),
];

// Catalogue drills for a target that the library doesn't already have.
export const suggestionsForFocus = (library, focusId) => CATALOGUE
  .filter(x => matchesFocus(x.muscles, focusId))
  .filter(x => !library.some(e => matchKey(e.name) === matchKey(x.name)));
