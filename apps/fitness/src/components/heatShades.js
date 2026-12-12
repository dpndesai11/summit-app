// The five heat shades, none to most. The app colour gets stronger with more
// work; on a light page the top shade is also mixed with black so it reads darker.
export const HEAT = [
  { fill: 'fill-gray-300/70 dark:fill-[#3a3e46]', swatch: 'bg-gray-300/70 dark:bg-[#3a3e46]' },
  { fill: 'fill-primary/30', swatch: 'bg-primary/30' },
  { fill: 'fill-primary/55', swatch: 'bg-primary/55' },
  { fill: 'fill-primary/80', swatch: 'bg-primary/80' },
  {
    fill: 'fill-[color-mix(in_srgb,var(--primary)_75%,black)] dark:fill-primary',
    swatch: 'bg-[color-mix(in_srgb,var(--primary)_75%,black)] dark:bg-primary',
  },
];
