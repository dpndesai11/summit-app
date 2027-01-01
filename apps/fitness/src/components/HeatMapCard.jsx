import { useState } from 'react';
import { MUSCLES } from '../lib/muscles';
import { RANGES, STEPS, levelFor, muscleLoad, formatScore, groupScores } from '../lib/heat';
import { HeatBody } from './MuscleMap';
import Octagon from './Octagon';
import { HEAT } from './heatShades';

// The top of Today: the body shaded by how much each muscle has been trained.
export default function HeatMapCard({ strengthLogs, sessions, library, todayISO }) {
  const [rangeId, setRangeId] = useState('week');
  const [picked, setPicked] = useState(null);
  const [all, setAll] = useState(false);
  const range = RANGES.find(r => r.id === rangeId);
  const load = muscleLoad(strengthLogs, sessions, library, todayISO, range.days);
  const levels = Object.fromEntries(MUSCLES.map(m => [m.id, levelFor(load[m.id].score, range.weeks)]));
  const trained = MUSCLES.filter(m => load[m.id].score > 0).sort((a, b) => load[b.id].score - load[a.id].score);
  const untrained = MUSCLES.filter(m => !(load[m.id].score > 0));
  const summary = trained.length
    ? `Muscles trained in the last ${range.label}: ${trained.map(m => `${m.label} ${formatScore(load[m.id].score)}`).join(', ')}`
    : `No muscles trained in the last ${range.label}`;

  return (
    <section className="bg-white dark:bg-[#211b34] rounded-3xl border border-gray-200 dark:border-violet-400/15 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-black dark:text-white">Muscles trained</h2>
        <div className="flex gap-1" role="group" aria-label="Time range">
          {RANGES.map(r => (
            <button key={r.id} onClick={() => setRangeId(r.id)} aria-pressed={r.id === rangeId}
              className={`min-h-[44px] whitespace-nowrap px-3 rounded-full text-sm font-bold ${r.id === rangeId ? 'bg-primary text-on-primary' : 'bg-gray-100 dark:bg-violet-400/10 text-black dark:text-white'}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <HeatBody levels={levels} label={summary} onPick={(id) => { setPicked(id); setAll(true); }} className="mt-3" />
      <Octagon groups={groupScores(load)} weeks={range.weeks} />

      {all && (<>
      <div className="flex items-center justify-center gap-2 mt-2 text-sm text-black dark:text-white" aria-hidden="true">
        <span>Less</span>
        {HEAT.map((s, i) => <span key={i} className={`w-5 h-3.5 rounded ${s.swatch}`} />)}
        <span>More</span>
      </div>
      <p className="text-xs text-center text-black dark:text-white mt-1">
        Full colour is {STEPS[STEPS.length - 1] * range.weeks}+ sets. Helping muscles count half.
      </p>

      {trained.length === 0 ? (
        <p className="text-base text-center text-black dark:text-white mt-3">Nothing logged in the last {range.label}. Log a set and it shows up here.</p>
      ) : (
        <ul className="mt-3 space-y-1">
          {trained.map(m => {
            const open = picked === m.id;
            return (
              <li key={m.id}>
                <button onClick={() => setPicked(open ? null : m.id)} aria-expanded={open}
                  className="w-full min-h-[44px] flex items-center gap-3 text-left">
                  <span className={`w-4 h-4 rounded flex-shrink-0 ${HEAT[levels[m.id]].swatch}`} aria-hidden="true" />
                  <span className="flex-1 text-base font-semibold text-black dark:text-white">{m.label}</span>
                  <span className="text-base tabular-nums text-black dark:text-white">{formatScore(load[m.id].score)}</span>
                </button>
                {open && (
                  <ul className="ml-7 mb-2 text-sm text-black dark:text-white">
                    {Object.entries(load[m.id].exercises).sort((a, b) => b[1] - a[1]).map(([name, sets]) => (
                      <li key={name}>{name.split('\t')[0]}: {formatScore(sets)}</li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {trained.length > 0 && untrained.length > 0 && (
        <p className="text-sm text-black dark:text-white mt-2"><span className="font-bold">Not trained:</span> {untrained.map(m => m.label).join(', ')}</p>
      )}
      </>)}
      <button onClick={() => setAll(v => !v)} aria-expanded={all}
        className="w-full min-h-[44px] mt-2 rounded-full bg-gray-100 dark:bg-violet-400/10 text-sm font-bold text-black dark:text-white">
        {all ? 'Hide details' : 'Show details'}
      </button>
    </section>
  );
}
