import { MUSCLES, cycleMuscle } from '../lib/muscles';
import MuscleMap from './MuscleMap';

// Edit which muscles a drill works. Tap a muscle once for main, twice for helping,
// a third time to clear it. The body shows the result as you go.
export default function MusclePicker({ value, onChange, showMap = true }) {
  return (
    <div className="space-y-3">
      {showMap && <MuscleMap primary={value.primary} secondary={value.secondary} />}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Muscles worked">
        {MUSCLES.map(({ id, label }) => {
          const state = value.primary.includes(id) ? 'main' : value.secondary.includes(id) ? 'helping' : 'off';
          return (
            <button
              key={id}
              onClick={() => onChange(cycleMuscle(value, id))}
              aria-label={`${label}: ${state === 'off' ? 'not worked' : state}`}
              className={`min-h-[44px] px-3.5 rounded-full text-base font-semibold border-2 ${
                state === 'main' ? 'bg-primary text-on-primary border-primary'
                  : state === 'helping' ? 'bg-primary-soft border-primary text-black dark:text-white'
                  : 'border-gray-200 dark:border-violet-400/25 text-black dark:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-black dark:text-white">Tap once for main, twice for helping, a third time to clear.</p>
    </div>
  );
}
