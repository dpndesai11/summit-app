import { FOCUSES } from '../lib/muscles';

// "What are you training?" chips: Pull, Push, Chest, Legs... Tap one to pick it,
// tap it again (or All) to clear. Bare buttons, never a label around a button.
export default function FocusChips({ value, onChange, allLabel = 'All' }) {
  const chip = (id, label) => (
    <button
      key={id || 'all'}
      onClick={() => onChange(value === id ? null : id)}
      aria-pressed={value === id}
      className={`min-h-[44px] px-4 rounded-full text-base font-semibold border-2 ${
        value === id ? 'bg-primary text-on-primary border-primary' : 'border-gray-200 dark:border-violet-400/25 text-black dark:text-white'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Target">
      {chip(null, allLabel)}
      {FOCUSES.map(f => chip(f.id, f.label))}
    </div>
  );
}
