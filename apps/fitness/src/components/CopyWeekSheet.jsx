import { useState } from 'react';
import { Check } from 'lucide-react';
import { BottomSheet } from '@summit/core';
import { formatShortDate } from '../lib/model';
import { copyWeek } from '../lib/block';
import { shiftISO } from '../lib/training';

// Tick the weeks that should get the same sessions as the week being viewed.
export default function CopyWeekSheet({ w, from, onClose }) {
  const { weekPlans, planFor, updateWeekPlans, showToast } = w;
  const [chosen, setChosen] = useState([]);
  const weeks = Array.from({ length: 8 }, (_, i) => shiftISO(from, 7 * (i + 1)));
  const toggle = (m) => setChosen(c => (c.includes(m) ? c.filter(x => x !== m) : [...c, m]));
  const count = chosen.length === 1 ? '1 week' : `${chosen.length} weeks`;

  return (
    <BottomSheet open onClose={onClose} title={`Copy week of ${formatShortDate(from)}`}>
      <div className="space-y-2 pb-2">
        <p className="text-base text-black dark:text-white">Pick the weeks to copy it to. A week with its own plan is replaced.</p>
        {weeks.map(m => {
          const on = chosen.includes(m);
          return (
            <button key={m} onClick={() => toggle(m)} aria-pressed={on}
              className={`w-full min-h-[52px] px-3 rounded-xl border-2 flex items-center gap-3 text-left text-black dark:text-white ${on ? 'border-primary bg-primary-soft' : 'border-gray-200 dark:border-violet-400/15'}`}>
              <span className={`w-6 h-6 rounded-md border-2 flex items-center justify-center flex-shrink-0 ${on ? 'bg-primary border-primary text-on-primary' : 'border-border-strong'}`}>
                {on && <Check className="w-4 h-4" aria-hidden="true" />}
              </span>
              <span className="flex-1 text-base font-semibold">{formatShortDate(m)} – {formatShortDate(shiftISO(m, 6))}</span>
              {weekPlans[m] && <span className="text-sm">has a plan</span>}
            </button>
          );
        })}
        <button disabled={!chosen.length}
          onClick={() => { updateWeekPlans(copyWeek(weekPlans, planFor, from, chosen)); showToast(`Copied to ${count}`); onClose(); }}
          className="w-full min-h-[52px] rounded-xl bg-primary text-on-primary text-base font-bold disabled:opacity-40">
          {chosen.length ? `Copy to ${count}` : 'Pick a week'}
        </button>
      </div>
    </BottomSheet>
  );
}
