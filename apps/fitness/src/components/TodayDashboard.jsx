import { Check, CalendarCheck, Dumbbell, Pencil, Route, Timer } from 'lucide-react';

const panel = 'bg-white dark:bg-[#211b34] rounded-3xl border border-gray-200 dark:border-violet-400/15';

// A small Matterhorn, drawn faintly in the corner of the hero card. It keeps its
// shape at any width ("meet"), so wide screens don't blow it up into flat slabs.
const Ridge = () => (
  <svg viewBox="0 0 200 110" preserveAspectRatio="xMaxYMax meet" className="absolute right-0 bottom-0 w-2/3 h-full pointer-events-none" aria-hidden="true">
    <path d="M0 110 L16 101 L38 84 L46 75 L55 67 L66 58 L73 47 L75 33 L85 28 L85 20 L90 12 L92 8 L97 8 L103 9 L110 16 L123 28 L123 32 L123 37 L127 42 L135 49 L139 58 L147 59 L157 66 L177 76 L200 87 L200 110 Z" fill="currentColor" opacity="0.12" />
    <path d="M92 8 L97 26 L93 40 L84 57 L82 71 L81 83 L67 87 L59 102 L43 111 L0 110 L16 101 L38 84 L46 75 L55 67 L66 58 L73 47 L75 33 L85 28 L85 20 L90 12 L92 8 Z" fill="currentColor" opacity="0.1" />
  </svg>
);

// The bright card that leads the day: what's on, and one button to get going.
export function HeroCard({ eyebrow, title, detail, action }) {
  return (
    <span className="hud-hero relative block overflow-hidden rounded-3xl bg-primary text-on-primary p-5">
      <Ridge />
      <span className="relative flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{eyebrow}</span>
          <span className="block text-2xl font-display font-extrabold leading-tight mt-1">{title}</span>
          <span className="block text-sm font-medium mt-1">{detail}</span>
        </span>
        <span className="w-11 h-11 rounded-full bg-on-primary text-primary flex items-center justify-center flex-shrink-0">
          <Dumbbell className="w-5 h-5" aria-hidden="true" />
        </span>
      </span>
      {action && (
        <span className="relative inline-flex items-center gap-2 mt-5 min-h-[44px] px-5 rounded-full bg-on-primary text-primary text-base font-bold">
          {action}
        </span>
      )}
    </span>
  );
}

const WELL = 'bg-gray-100 dark:bg-violet-400/10';
// Tiles that sit straight on the page need to be cards, or they vanish into it in light mode.
const CARD = 'bg-white dark:bg-[#211b34] border border-gray-200 dark:border-violet-400/15';

const Tile = ({ icon: Icon, value, label, surface = WELL }) => (
  <div className={`rounded-2xl ${surface} px-2 py-3 text-center`}>
    <Icon className="w-5 h-5 mx-auto text-primary" aria-hidden="true" />
    <div className="text-xl font-display font-extrabold text-black dark:text-white mt-1.5 leading-none tabular-nums">{value}</div>
    <div className="text-xs font-medium text-black dark:text-white mt-1">{label}</div>
  </div>
);

// A half ring that fills with today's sets.
export function ProgressCard({ progress, finished = [], onEdit }) {
  const arc = 'M 14 96 A 86 86 0 0 1 186 96';
  return (
    <div className={`${panel} p-4`}>
      <h2 className="text-lg font-bold text-black dark:text-white">Today’s progress</h2>
      <div className="relative mx-auto max-w-[240px] mt-2">
        <svg viewBox="0 0 200 106" className="w-full" role="img" aria-label={`${progress.percent}% of today’s sets done`}>
          <path d={arc} fill="none" strokeWidth="14" strokeLinecap="round" className="stroke-gray-200 dark:stroke-violet-400/20" />
          {progress.percent > 0 && (
            <path d={arc} fill="none" strokeWidth="14" strokeLinecap="round" pathLength="100" strokeDasharray={`${progress.percent} 100`} className="hud-ring stroke-primary" />
          )}
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <div className="text-4xl font-display font-extrabold text-black dark:text-white leading-none tabular-nums">{progress.percent}%</div>
          <div className="text-sm font-medium text-black dark:text-white">completed</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-4">
        {finished.length > 0 && progress.percent === 100
          ? <Tile icon={Check} value={progress.setsLogged} label={progress.setsLogged === 1 ? 'set logged' : 'sets logged'} />
          : <Tile icon={Check} value={`${progress.done}/${progress.total}`} label="sets" />}
        <Tile icon={Dumbbell} value={`${progress.exercisesDone}/${progress.exercises}`} label="exercises" />
      </div>
      {finished.map(name => (
        <div key={name} className="flex items-center gap-3 mt-3" aria-live="polite">
          <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center flex-shrink-0">
            <Check className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="flex-1 min-w-0 text-base font-bold text-black dark:text-white">{name} completed</span>
          <button onClick={() => onEdit(name)} aria-label={`Edit ${name}`}
            className="min-h-[44px] px-4 rounded-full bg-gray-100 dark:bg-violet-400/10 text-sm font-bold text-black dark:text-white flex items-center gap-1.5">
            <Pencil className="w-4 h-4" aria-hidden="true" /> Edit
          </button>
        </div>
      ))}
    </div>
  );
}

export function WeekActivity({ stats }) {
  return (
    <div>
      <h2 className="text-lg font-bold text-black dark:text-white mb-2">This week</h2>
      <div className="grid grid-cols-3 gap-2">
        <Tile icon={CalendarCheck} surface={CARD} value={stats.days} label={stats.days === 1 ? 'day trained' : 'days trained'} />
        <Tile icon={Route} surface={CARD} value={stats.km} label="km" />
        <Tile icon={Timer} surface={CARD} value={stats.minutes} label="cardio min" />
      </div>
    </div>
  );
}
