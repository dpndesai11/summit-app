// The five heat shades, none to most. The app colour gets stronger with more
// work; on a light page the top shade is also mixed with black so it reads darker.
export const HEAT = [
  { fill: 'fill-[#aab2c0] dark:fill-[#596273]', swatch: 'bg-[#aab2c0] dark:bg-[#596273]' },
  { fill: 'fill-primary/45', swatch: 'bg-primary/45' },
  { fill: 'fill-primary/70', swatch: 'bg-primary/70' },
  { fill: 'fill-primary/90', swatch: 'bg-primary/90' },
  {
    fill: 'fill-[color-mix(in_srgb,var(--primary)_75%,black)] dark:fill-primary',
    swatch: 'bg-[color-mix(in_srgb,var(--primary)_75%,black)] dark:bg-primary',
  },
];
