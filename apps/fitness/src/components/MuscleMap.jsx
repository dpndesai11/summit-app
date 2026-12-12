import { MUSCLE_LABEL } from '../lib/muscles';
import { HEAT } from './heatShades';

// A front and a back body with the muscles an exercise (or a whole workout) works
// filled in the app's colour: main muscles solid, helping muscles lighter. Drawn
// here as simple shapes; each muscle is a region keyed by its id in lib/muscles.
// Left-side shapes are written once and mirrored for the right.

const BODY = 'fill-gray-200 dark:fill-[#2a2d33] stroke-gray-400 dark:stroke-[#4a4f58]';
const OFF = 'fill-gray-300/70 dark:fill-[#3a3e46]';
const MAIN = 'fill-primary';
const HELP = 'fill-primary-mid opacity-70';

// Both sides of a pair: the drawn shape, then the same shape flipped across the middle.
const Mirror = ({ children }) => (
  <>
    <g>{children}</g>
    <g transform="translate(200 0) scale(-1 1)">{children}</g>
  </>
);

function Figure({ view, cls, onPick }) {
  const r = (id, shape) => (<g data-muscle={id} className={cls(id)} onClick={onPick && (() => onPick(id))}>{shape}</g>);
  return (
    <svg viewBox="0 0 200 350" className="w-full h-auto" aria-hidden="true" focusable="false">
      {/* body */}
      <g className={BODY} strokeWidth="1.2">
        <circle cx="100" cy="26" r="16" />
        <rect x="92" y="40" width="16" height="16" rx="5" />
        <path d="M58 58 Q100 47 142 58 L134 100 Q131 130 128 152 L72 152 Q69 130 66 100 Z" />
        <path d="M72 150 L128 150 L130 180 L70 180 Z" />
        <Mirror>
          <path d="M64 60 Q48 66 46 94 L45 122 Q56 126 65 122 L69 90 Z" />
          <path d="M45 124 Q40 152 39 180 Q47 184 55 180 Q59 152 64 124 Z" />
          <ellipse cx="46" cy="190" rx="8" ry="9" />
          <path d="M71 178 L100 178 L98 254 Q86 260 75 254 Z" />
          <path d="M75 256 L97 256 L93 332 Q86 337 79 332 Z" />
          <ellipse cx="86" cy="341" rx="11" ry="5" />
        </Mirror>
      </g>

      {view === 'front' ? (
        <g stroke="none">
          <Mirror>
            {r('shoulders', <ellipse cx="58" cy="69" rx="11" ry="13" />)}
            {r('chest', <path d="M68 66 Q88 60 99 71 L99 100 Q85 109 71 100 Q63 83 68 66 Z" />)}
            {r('biceps', <path d="M49 82 Q46 100 48 118 L62 119 Q65 99 64 82 Z" />)}
            {r('forearms', <path d="M46 126 Q42 152 41 176 L54 178 Q58 152 63 127 Z" />)}
            {r('obliques', <path d="M72 102 L89 106 L89 150 L76 150 Q69 128 72 102 Z" />)}
            {r('hips', <path d="M78 154 L99 158 L99 182 L79 178 Z" />)}
            {r('quads', <path d="M73 184 L98 188 L97 250 Q86 256 76 250 Z" />)}
            {r('calves', <path d="M78 258 L95 258 L92 326 Q86 330 81 326 Z" />)}
          </Mirror>
          {r('abs', (
            <>
              {[106, 123, 140].map(y => <rect key={y} x="91" y={y} width="18" height="14" rx="4" />)}
            </>
          ))}
        </g>
      ) : (
        <g stroke="none">
          <Mirror>
            {r('reardelts', <ellipse cx="58" cy="69" rx="10" ry="12" />)}
            {r('triceps', <path d="M49 82 Q46 100 48 118 L62 119 Q65 99 64 82 Z" />)}
            {r('forearms', <path d="M46 126 Q42 152 41 176 L54 178 Q58 152 63 127 Z" />)}
            {r('lats', <path d="M68 84 L90 96 L90 146 L79 146 Q63 116 68 84 Z" />)}
            {r('glutes', <path d="M76 154 Q88 151 99 158 L99 190 Q84 194 75 182 Q71 167 76 154 Z" />)}
            {r('hamstrings', <path d="M76 196 L98 198 L97 250 Q86 256 78 250 Z" />)}
            {r('calves', <path d="M78 258 L95 258 L92 326 Q86 330 81 326 Z" />)}
          </Mirror>
          {r('traps', <path d="M88 54 Q100 49 112 54 L124 66 L100 86 L76 66 Z" />)}
          {r('midback', <path d="M90 74 L110 74 L110 106 L90 106 Z" />)}
          {r('lowback', <path d="M88 126 L112 126 L114 152 L86 152 Z" />)}
        </g>
      )}
    </svg>
  );
}

// The same two bodies shaded by amount: `levels` is { muscleId: 0-4 }. Tapping a
// muscle is a shortcut only; the list under the map does the same by keyboard.
export function HeatBody({ levels, label, onPick, className = '' }) {
  return (
    <figure className={className}>
      <div role="img" aria-label={label} className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
        {['front', 'back'].map(view => (
          <div key={view}>
            <Figure view={view} cls={(id) => HEAT[levels[id] || 0].fill} onPick={onPick} />
            <figcaption className="text-center text-xs font-semibold text-black dark:text-white capitalize">{view}</figcaption>
          </div>
        ))}
      </div>
    </figure>
  );
}

const names = (ids) => ids.map(id => MUSCLE_LABEL[id]).join(', ');

// `primary` / `secondary` are lists of muscle ids. For a whole workout pass the ids
// that any exercise works as a main / helping muscle.
export default function MuscleMap({ primary = [], secondary = [], className = '', legend = true }) {
  const main = new Set(primary);
  const help = new Set(secondary.filter(id => !main.has(id)));
  const cls = (id) => (main.has(id) ? MAIN : help.has(id) ? HELP : OFF);
  const summary = main.size + help.size === 0
    ? 'No muscles tagged'
    : `Main: ${names([...main]) || 'none'}. Helping: ${names([...help]) || 'none'}`;

  return (
    <figure className={className}>
      <div role="img" aria-label={summary} className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
        {['front', 'back'].map(view => (
          <div key={view}>
            <Figure view={view} cls={cls} />
            <figcaption className="text-center text-xs font-semibold text-black dark:text-white capitalize">{view}</figcaption>
          </div>
        ))}
      </div>
      {legend && (
        <div className="flex items-center justify-center gap-4 mt-2 text-sm text-black dark:text-white">
          <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-primary" aria-hidden="true" /> Main</span>
          <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-primary-mid opacity-70" aria-hidden="true" /> Helping</span>
        </div>
      )}
    </figure>
  );
}
