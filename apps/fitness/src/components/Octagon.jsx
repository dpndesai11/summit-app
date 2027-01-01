import { STEPS } from '../lib/heat';

const W = 320, H = 280, CX = W / 2, CY = H / 2, R = 92;
const point = (i, r) => {
  const a = (Math.PI / 4) * i - Math.PI / 2;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};
const ring = (radii) => radii.map((r, i) => point(i, r).join(',')).join(' ');

// Eight muscle groups as a radar: the further out, the more sets. The edge is the
// same "full colour" amount the body uses, and the rings are its shade steps.
export default function Octagon({ groups, weeks }) {
  const full = STEPS[STEPS.length - 1] * weeks;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm mx-auto h-auto" role="img"
      aria-label={`Sets by muscle group: ${groups.map(g => `${g.label} ${g.score}`).join(', ')}`}>
      {STEPS.slice(1).map(step => (
        <polygon key={step} points={ring(groups.map(() => (R * step * weeks) / full))}
          fill="none" strokeWidth="1" className="stroke-black/20 dark:stroke-white/20" />
      ))}
      {groups.map((g, i) => {
        const [x, y] = point(i, R);
        return <line key={g.label} x1={CX} y1={CY} x2={x} y2={y} strokeWidth="1" className="stroke-black/15 dark:stroke-white/15" />;
      })}
      <polygon points={ring(groups.map(g => R * Math.min(1, g.score / full)))}
        strokeWidth="2" strokeLinejoin="round" className="fill-primary/35 stroke-primary" />
      {groups.map((g, i) => {
        const [x, y] = point(i, R * Math.min(1, g.score / full));
        const [lx, ly] = point(i, R + 22);
        const anchor = Math.abs(lx - CX) < 5 ? 'middle' : lx > CX ? 'start' : 'end';
        const shift = anchor === 'start' ? -8 : anchor === 'end' ? 8 : 0;
        return (
          <g key={g.label}>
            {g.score > 0 && <circle cx={x} cy={y} r="3.5" className="fill-primary" />}
            <text x={lx + shift} y={ly - 2} textAnchor={anchor} fontSize="12" fontWeight="700" className="fill-black dark:fill-white">{g.label}</text>
            <text x={lx + shift} y={ly + 12} textAnchor={anchor} fontSize="11" className="fill-black dark:fill-white">{g.score}</text>
          </g>
        );
      })}
    </svg>
  );
}
