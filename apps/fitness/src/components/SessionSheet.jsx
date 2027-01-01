import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { BottomSheet } from '@summit/core';
import { TYPE_META, cycleExerciseType } from '../lib/exercises';
import { addToLibrary } from '../lib/library';
import { DAYS, formatShortDate } from '../lib/model';
import { dayDate, moveSession, removeSession, saveSession, usesOf } from '../lib/block';

const input = 'w-full min-h-[44px] px-3 rounded-xl bg-gray-100 dark:bg-violet-400/10 text-base text-black dark:text-white outline-none focus:ring-2 focus:ring-focus-ring';
const quiet = 'min-h-[48px] rounded-xl bg-gray-100 dark:bg-violet-400/10 text-base font-bold text-black dark:text-white flex items-center justify-center gap-2';
const icon = 'w-11 h-11 flex items-center justify-center text-black dark:text-white disabled:opacity-30';
const Field = ({ label, ...props }) => (
  <label className="block min-w-0">
    <span className="block text-xs font-bold text-black dark:text-white mb-0.5">{label}</span>
    <input className={input} {...props} />
  </label>
);

// One dated session: change its exercises, move it or take it off that day.
export default function SessionSheet({ w, mondays, session, onClose }) {
  const { templates, weekPlans, planFor, updateTemplates, updateWeekPlans, library, updateLibrary,
    getWorkoutEntry, setWorkoutEntry, showToast } = w;
  const { monday, day, name } = session;
  const template = templates.find(t => t.name === name);
  const [rows, setRows] = useState(() => (template?.exercises || []).map((e, i) => ({ ...e, key: i })));
  const [adding, setAdding] = useState('');
  const date = dayDate(monday, day);
  const [moveTo, setMoveTo] = useState(date);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const uses = usesOf(weekPlans, mondays, name);

  const patch = (i, p) => setRows(r => r.map((e, j) => (j === i ? { ...e, ...p } : e)));
  const swap = (i, j) => setRows(r => { const n = [...r]; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const add = () => {
    const typed = adding.trim();
    if (!typed) return;
    const { library: lib, entry } = addToLibrary(library, typed, 'weight');
    if (lib !== library) updateLibrary(lib);
    setRows(r => [...r, { name: entry.name, type: entry.type, sets: 3, key: Date.now() }]);
    setAdding('');
  };
  // Blank fields are left off rather than saved as empty values.
  const clean = () => rows.map(({ key: _key, sets, rx, note, kg, minutes, ...e }) => ({
    ...e,
    ...(Number(sets) > 0 ? { sets: Number(sets) } : {}),
    ...(rx ? { rx } : {}),
    ...(note ? { note } : {}),
    ...(Number(kg) > 0 ? { kg: Number(kg) } : {}),
    ...(Number(minutes) > 0 ? { minutes: Number(minutes) } : {}),
  }));
  const save = (scope) => {
    const full = { ...weekPlans, [monday]: planFor(monday) };
    const r = saveSession({ templates, weekPlans: full, mondays, monday, day, name, exercises: clean(), scope });
    updateTemplates(r.templates);
    if (r.weekPlans !== full) {
      updateWeekPlans(r.weekPlans);
      setWorkoutEntry(day, r.name, getWorkoutEntry(day, name));
    }
    showToast('Session saved');
    onClose();
  };
  const move = () => {
    const to = mondays.flatMap(m => DAYS.map(d => ({ monday: m, day: d }))).find(x => dayDate(x.monday, x.day) === moveTo);
    if (!to) { showToast('Pick a date inside the block.', true); return; }
    updateWeekPlans(moveSession(weekPlans, planFor, { monday, day }, to, name));
    setWorkoutEntry(to.day, name, getWorkoutEntry(day, name));
    showToast(`Moved to ${formatShortDate(moveTo)}`);
    onClose();
  };
  const remove = () => {
    if (!confirmRemove) { setConfirmRemove(true); return; }
    updateWeekPlans({ ...weekPlans, [monday]: removeSession(planFor(monday), day, name) });
    onClose();
  };

  return (
    <BottomSheet open onClose={onClose} title={`${day.slice(0, 3)} ${formatShortDate(date)}`}>
      <div className="space-y-3 pb-2">
        <div className="text-lg font-bold text-black dark:text-white">{name}</div>
        {rows.map((e, i) => {
          const meta = TYPE_META[e.type] || TYPE_META.weight;
          const Icon = meta.icon;
          return (
            <div key={e.key} className="rounded-2xl border border-gray-200 dark:border-violet-400/15 p-3 space-y-2">
              <div className="flex items-center gap-1">
                <button onClick={() => patch(i, { type: cycleExerciseType(e.type) })} aria-label={`${meta.label}. Tap to change type of ${e.name}`} className={icon}>
                  <Icon className={`w-5 h-5 ${meta.iconText}`} />
                </button>
                <span className="flex-1 min-w-0 text-base font-bold text-black dark:text-white">{e.name}</span>
                <button className={icon} onClick={() => swap(i, i - 1)} disabled={i === 0} aria-label={`Move ${e.name} up`}><ArrowUp className="w-4 h-4" /></button>
                <button className={icon} onClick={() => swap(i, i + 1)} disabled={i === rows.length - 1} aria-label={`Move ${e.name} down`}><ArrowDown className="w-4 h-4" /></button>
                <button className={icon} onClick={() => setRows(r => r.filter((_, j) => j !== i))} aria-label={`Delete ${e.name}`}><Trash2 className="w-4 h-4 text-danger" /></button>
              </div>
              {e.type === 'cardio' ? (
                <div className="grid grid-cols-[1fr_2fr] gap-2">
                  <Field label="Minutes" type="number" inputMode="numeric" value={e.minutes ?? ''} onChange={ev => patch(i, { minutes: ev.target.value })} />
                  <Field label="Notes" value={e.note ?? ''} onChange={ev => patch(i, { note: ev.target.value })} />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <Field label="Sets" type="number" inputMode="numeric" value={e.sets ?? ''} onChange={ev => patch(i, { sets: ev.target.value })} />
                    <Field label="Reps or time" value={e.rx ?? ''} placeholder="8, 6–8, 30s" onChange={ev => patch(i, { rx: ev.target.value })} />
                    <Field label="Kg" type="number" inputMode="decimal" step="0.5" value={e.kg ?? ''} onChange={ev => patch(i, { kg: ev.target.value })} />
                  </div>
                  <Field label="Notes" value={e.note ?? ''} onChange={ev => patch(i, { note: ev.target.value })} />
                </>
              )}
            </div>
          );
        })}
        <div className="flex gap-2">
          <input className={input} list="library-names" value={adding} onChange={e => setAdding(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && add()} placeholder="Add an exercise" aria-label="Add an exercise" />
          <datalist id="library-names">{library.map(e => <option key={e.id} value={e.name} />)}</datalist>
          <button onClick={add} className={`${quiet} px-4`} aria-label="Add"><Plus className="w-5 h-5" /></button>
        </div>

        {uses > 1 ? (
          <div className="space-y-2">
            <button onClick={() => save('one')} className="w-full min-h-[52px] rounded-xl bg-primary text-on-primary text-base font-bold">Save for this day only</button>
            <button onClick={() => save('all')} className={`w-full ${quiet}`}>Save for all {uses} days</button>
          </div>
        ) : (
          <button onClick={() => save('all')} className="w-full min-h-[52px] rounded-xl bg-primary text-on-primary text-base font-bold">Save session</button>
        )}

        <div className="flex gap-2 items-end pt-3 border-t border-gray-200 dark:border-violet-400/15">
          <Field label="Move to date" type="date" value={moveTo} min={mondays[0]} onChange={e => setMoveTo(e.target.value)} />
          <button onClick={move} disabled={moveTo === date} className={`${quiet} px-5 disabled:opacity-40`}>Move</button>
        </div>
        <button onClick={remove} className={`w-full ${quiet}`}>
          <Trash2 className="w-5 h-5 text-danger" /> {confirmRemove ? 'Tap again to remove' : 'Remove from this day'}
        </button>
      </div>
    </BottomSheet>
  );
}
