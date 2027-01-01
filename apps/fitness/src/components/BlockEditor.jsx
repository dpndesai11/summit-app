import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Settings2 } from 'lucide-react';
import { BottomSheet } from '@summit/core';
import SessionSheet from './SessionSheet';
import { DAYS, REST_WEEK, dayList, formatShortDate } from '../lib/model';
import { mondayOf } from '../lib/stats';
import { addSession, blockMondays, dayDate, uniqueName } from '../lib/block';

const card = 'bg-white dark:bg-[#211b34] rounded-2xl border border-gray-200 dark:border-violet-400/15';
const input = 'w-full min-h-[48px] px-3 rounded-xl bg-gray-100 dark:bg-violet-400/10 text-base text-black dark:text-white outline-none focus:ring-2 focus:ring-focus-ring';
const quiet = 'min-h-[44px] px-4 rounded-xl bg-gray-100 dark:bg-violet-400/10 text-sm font-bold text-black dark:text-white';
const primary = 'w-full min-h-[52px] rounded-xl bg-primary text-on-primary text-base font-bold';

function DetailsSheet({ w, block, onClose }) {
  const [draft, setDraft] = useState({ name: block.name, start: block.start, end: block.end, rules: (block.rules || []).join('\n') });
  const set = (k) => (e) => setDraft(d => ({ ...d, [k]: e.target.value }));
  const valid = draft.name.trim() && draft.start && draft.end >= draft.start;
  const save = () => {
    w.updateTrainingBlocks(w.trainingBlocks.map(b => (b.id === block.id
      ? { ...b, name: draft.name.trim(), start: draft.start, end: draft.end, rules: draft.rules.split('\n').map(s => s.trim()).filter(Boolean) }
      : b)));
    onClose();
  };
  return (
    <BottomSheet open onClose={onClose} title="Block details">
      <div className="space-y-3 pb-2">
        {[['Name', 'name', 'text'], ['Starts', 'start', 'date'], ['Ends', 'end', 'date']].map(([label, k, type]) => (
          <label key={k} className="block">
            <span className="block text-base font-bold text-black dark:text-white mb-1">{label}</span>
            <input className={input} type={type} value={draft[k]} onChange={set(k)} />
          </label>
        ))}
        <label className="block">
          <span className="block text-base font-bold text-black dark:text-white mb-1">Rules (one per line)</span>
          <textarea className={`${input} py-2`} rows={6} value={draft.rules} onChange={set('rules')} />
        </label>
        <button onClick={save} disabled={!valid} className={`${primary} disabled:opacity-40`}>Save</button>
      </div>
    </BottomSheet>
  );
}

function AddSheet({ w, monday, day, onClose, onNew }) {
  const [name, setName] = useState('');
  const add = (workout) => {
    w.updateWeekPlans({ ...w.weekPlans, [monday]: addSession(w.planFor(monday), day, workout) });
    onClose();
  };
  const create = () => {
    const fresh = uniqueName(w.templates, name.trim());
    w.updateTemplates([...w.templates, { id: Date.now(), name: fresh, exercises: [] }]);
    add(fresh);
    onNew(fresh);
  };
  return (
    <BottomSheet open onClose={onClose} title={`Add to ${day.slice(0, 3)} ${formatShortDate(dayDate(monday, day))}`}>
      <div className="space-y-2 pb-2">
        <div className="flex gap-2">
          <input className={input} value={name} onChange={e => setName(e.target.value)} placeholder="New workout name" aria-label="New workout name" />
          <button onClick={create} disabled={!name.trim()} className={`${quiet} disabled:opacity-40`}>Create</button>
        </div>
        {w.templates.filter(t => !dayList(w.planFor(monday)[day]).includes(t.name)).slice().reverse().map(t => (
          <button key={t.id} onClick={() => add(t.name)} className={`${quiet} w-full text-left text-base`}>{t.name}</button>
        ))}
      </div>
    </BottomSheet>
  );
}

// The whole block, week by week: tap a session to change it, + to add one.
export default function BlockEditor({ w, block }) {
  const { planFor, weekPlans, updateWeekPlans, trainingWeeks, todayISO } = w;
  const mondays = blockMondays(block);
  const thisMonday = mondayOf(todayISO);
  const [open, setOpen] = useState(mondays.includes(thisMonday) ? thisMonday : mondays[0]);
  const [session, setSession] = useState(null);
  const [adding, setAdding] = useState(null);
  const [details, setDetails] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const apply = (monday, plan, key) => {
    if (confirm !== key) { setConfirm(key); return; }
    updateWeekPlans({ ...weekPlans, [monday]: plan });
    setConfirm(null);
  };

  return (
    <section>
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-black dark:text-white truncate">{block.name}</h2>
          <p className="text-sm text-black dark:text-white">{formatShortDate(block.start)} – {formatShortDate(block.end)}</p>
        </div>
        <button onClick={() => setDetails(true)} className={`${quiet} flex items-center gap-1.5 flex-shrink-0`}>
          <Settings2 className="w-4 h-4" /> Edit block
        </button>
      </div>

      <div className="space-y-2">
        {mondays.map(monday => {
          const plan = planFor(monday);
          const label = monday >= block.start ? trainingWeeks.find(t => t.weekStart === monday)?.label : '';
          const inRange = DAYS.filter(d => dayDate(monday, d) >= block.start && dayDate(monday, d) <= block.end);
          const count = inRange.reduce((n, d) => n + dayList(plan[d]).length, 0);
          const isOpen = open === monday;
          const previous = shiftBack(mondays, monday);
          return (
            <div key={monday} className={card}>
              <button onClick={() => { setOpen(isOpen ? null : monday); setConfirm(null); }} aria-expanded={isOpen}
                className="w-full min-h-[56px] px-4 flex items-center gap-3 text-left">
                <span className="flex-1 min-w-0">
                  <span className="block text-base font-bold text-black dark:text-white">Week of {formatShortDate(monday)}{monday === thisMonday ? ' · now' : ''}</span>
                  <span className="block text-sm text-black dark:text-white">{label ? `${label} · ` : ''}{count} session{count === 1 ? '' : 's'}</span>
                </span>
                <ChevronDown className={`w-5 h-5 text-black dark:text-white transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-3 pb-3">
                  {DAYS.map(day => {
                    const date = dayDate(monday, day);
                    if (date < block.start || date > block.end) return null;
                    return (
                      <div key={day} className="flex gap-2 py-1.5 border-t border-gray-100 dark:border-violet-400/15">
                        <div className="w-14 flex-shrink-0 pt-2.5 text-sm font-bold text-black dark:text-white">
                          {day.slice(0, 3)} {Number(date.slice(8))}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          {dayList(plan[day]).map(name => (
                            <button key={name} onClick={() => setSession({ monday, day, name })} aria-label={`Edit ${name}, ${day} ${formatShortDate(date)}`}
                              className="w-full min-h-[44px] px-3 rounded-xl bg-primary-soft flex items-center gap-2 text-left">
                              <span className="flex-1 min-w-0 text-base font-semibold text-black dark:text-white">{name}</span>
                              <ChevronRight className="w-4 h-4 text-black dark:text-white flex-shrink-0" />
                            </button>
                          ))}
                          {dayList(plan[day]).length === 0 && <div className="min-h-[44px] flex items-center text-base text-black dark:text-white">Rest</div>}
                        </div>
                        <button onClick={() => setAdding({ monday, day })} aria-label={`Add to ${day} ${formatShortDate(date)}`}
                          className="w-11 h-11 flex items-center justify-center text-black dark:text-white flex-shrink-0">
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    );
                  })}
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {previous && (
                      <button onClick={() => apply(monday, planFor(previous), `copy-${monday}`)} className={quiet}>
                        {confirm === `copy-${monday}` ? 'Tap again to replace' : 'Copy week before'}
                      </button>
                    )}
                    <button onClick={() => apply(monday, { ...REST_WEEK }, `clear-${monday}`)} className={quiet}>
                      {confirm === `clear-${monday}` ? 'Tap again to clear' : 'Clear week'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {session && <SessionSheet key={`${session.monday}-${session.day}-${session.name}`} w={w} mondays={mondays} session={session} onClose={() => setSession(null)} />}
      {adding && <AddSheet w={w} {...adding} onClose={() => setAdding(null)} onNew={(name) => setSession({ ...adding, name })} />}
      {details && <DetailsSheet w={w} block={block} onClose={() => setDetails(false)} />}
    </section>
  );
}

const shiftBack = (mondays, monday) => mondays[mondays.indexOf(monday) - 1] || null;
