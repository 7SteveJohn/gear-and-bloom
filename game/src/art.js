// Procedural art: every flower, gear and icon is an SVG string built here.
// No image files, no fonts, no network — the whole greenhouse is drawn from
// petal counts, hues and brass gradients.

function petalPath(len, wid) {
  // One petal pointing up from the origin, as a closed teardrop.
  return `M0 0 C ${wid} ${-len * 0.35}, ${wid * 0.72} ${-len * 0.85}, 0 ${-len} ` +
    `C ${-wid * 0.72} ${-len * 0.85}, ${-wid} ${-len * 0.35}, 0 0 Z`;
}

// A mechanical flower: two rings of enamel petals around a toothed brass
// cog heart, on a riveted stem. `frost` swaps the palette to ice glass.
export function flowerSvg(card, { frost = false, size = 120 } = {}) {
  const hue = card.hue;
  const petal = frost ? `hsl(${hue} 78% 68%)` : `hsl(${hue} 78% 62%)`;
  const petalDeep = frost ? `hsl(${hue} 70% 46%)` : `hsl(${hue} 72% 44%)`;
  const petalLight = frost ? `hsl(${hue} 88% 84%)` : `hsl(${hue} 90% 78%)`;
  const brass = frost ? '#9fb8c8' : '#c9962e';
  const brassDeep = frost ? '#5f7d92' : '#8a5f14';
  const petals = card.petals;
  let ring = '';
  for (let i = 0; i < petals; i++) {
    const angle = (360 / petals) * i;
    ring += `<path d="${petalPath(38, 13)}" fill="${petal}" stroke="${petalDeep}" stroke-width="1.6" transform="rotate(${angle})"/>`;
  }
  let inner = '';
  for (let i = 0; i < petals; i++) {
    const angle = (360 / petals) * i + 180 / petals;
    inner += `<path d="${petalPath(25, 9)}" fill="${petalLight}" stroke="${petalDeep}" stroke-width="1.2" transform="rotate(${angle})"/>`;
  }
  // Cog heart: 8 teeth as rotated rects behind a brass disc.
  let teeth = '';
  for (let i = 0; i < 8; i++) {
    teeth += `<rect x="-3.4" y="-17" width="6.8" height="9" rx="1.6" fill="${brass}" stroke="${brassDeep}" stroke-width="1" transform="rotate(${i * 45})"/>`;
  }
  return `<svg viewBox="-50 -58 100 116" width="${size}" height="${size * 1.16}" aria-hidden="true">
    <path d="M0 8 C -2 26, 2 40, 0 56" fill="none" stroke="${frost ? '#7fa3b8' : '#3f7d4e'}" stroke-width="5" stroke-linecap="round"/>
    <path d="M0 34 C -16 30, -24 20, -25 10 C -14 12, -4 20, 0 34 Z" fill="${frost ? '#a8c8dc' : '#57a05e'}" stroke="${frost ? '#6d93ab' : '#356b3d'}" stroke-width="1.4"/>
    <path d="M0 42 C 15 39, 22 30, 23 21 C 13 22, 4 30, 0 42 Z" fill="${frost ? '#c2dcee' : '#6cb56f'}" stroke="${frost ? '#6d93ab' : '#356b3d'}" stroke-width="1.4"/>
    <g>${ring}</g><g>${inner}</g>
    <g>${teeth}<circle r="12.5" fill="${brass}" stroke="${brassDeep}" stroke-width="1.6"/>
    <circle r="5.2" fill="${frost ? '#e8f4fc' : '#f7e3ac'}" stroke="${brassDeep}" stroke-width="1.2"/></g>
  </svg>`;
}

// A standalone brass gear, used for the title arch, buttons and sun counter.
export function gearSvg({ size = 60, teeth = 10, fill = '#c9962e', deep = '#8a5f14', cls = '' } = {}) {
  let rects = '';
  for (let i = 0; i < teeth; i++) {
    rects += `<rect x="-4.5" y="-30" width="9" height="11" rx="2" fill="${fill}" stroke="${deep}" stroke-width="1.4" transform="rotate(${(360 / teeth) * i})"/>`;
  }
  return `<svg class="${cls}" viewBox="-34 -34 68 68" width="${size}" height="${size}" aria-hidden="true">
    ${rects}<circle r="22" fill="${fill}" stroke="${deep}" stroke-width="2"/>
    <circle r="13" fill="none" stroke="${deep}" stroke-width="2" opacity="0.55"/>
    <circle r="6" fill="#fdf6e0" stroke="${deep}" stroke-width="1.6"/></svg>`;
}

// Keyword icons, drawn to sit beside the keyword word on every card.
export function keywordIcon(kw) {
  const paths = {
    thorns: '<path d="M4 20 C8 12, 12 8, 20 4 M9 15 L7 9 M13 11 L12 5 M16 8 L17 3" fill="none" stroke="#b03060" stroke-width="2.4" stroke-linecap="round"/>',
    bloom: '<circle cx="12" cy="12" r="3.4" fill="#e2543e"/><path d="M12 3 C14 6, 14 8, 12 9.4 C10 8, 10 6, 12 3 M12 21 C10 18, 10 16, 12 14.6 C14 16, 14 18, 12 21 M3 12 C6 10, 8 10, 9.4 12 C8 14, 6 14, 3 12 M21 12 C18 14, 16 14, 14.6 12 C16 10, 18 10, 21 12" fill="#f28c6b" stroke="#c94f30" stroke-width="1.2"/>',
    overwind: '<path d="M13 2 L5 13 H11 L9.5 22 L19 10 H13 Z" fill="#f2b01e" stroke="#a86e00" stroke-width="1.4" stroke-linejoin="round"/>',
    frostbite: '<path d="M12 2 V22 M4 6 L20 18 M20 6 L4 18 M12 2 L9 5 M12 2 L15 5 M12 22 L9 19 M12 22 L15 19" stroke="#4d9fd6" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
  };
  return `<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">${paths[kw] ?? ''}</svg>`;
}

export const KEYWORD_LABEL = {
  thorns: 'Thorns',
  bloom: 'Bloom',
  overwind: 'Overwind',
  frostbite: 'Frostbite',
};

// The gardener and the warden, as simple brass-and-enamel portrait medallions.
export function portraitSvg(who, size = 74) {
  if (who === 'warden') {
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="50" cy="50" r="47" fill="#dceef8" stroke="#7fa8c4" stroke-width="3"/>
      <path d="M50 8 L58 30 L50 24 L42 30 Z M24 20 L38 34 L30 36 L22 44 Z M76 20 L62 34 L70 36 L78 44 Z" fill="#a8d2ec" stroke="#5f8fb4" stroke-width="1.6"/>
      <circle cx="50" cy="52" r="24" fill="#f2f8fc" stroke="#7fa8c4" stroke-width="2"/>
      <path d="M36 50 L46 54 M64 50 L54 54" stroke="#2c5a7c" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M40 68 C46 64, 54 64, 60 68" fill="none" stroke="#2c5a7c" stroke-width="3" stroke-linecap="round"/>
      <path d="M26 88 C34 76, 66 76, 74 88 L74 96 L26 96 Z" fill="#4d7fa3"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="50" cy="50" r="47" fill="#fdf3d8" stroke="#c9962e" stroke-width="3"/>
    <path d="M22 40 C26 20, 74 20, 78 40 C64 34, 36 34, 22 40 Z" fill="#3f7d4e"/>
    <circle cx="50" cy="24" r="7" fill="#e2543e" stroke="#b03a26" stroke-width="1.6"/>
    <circle cx="50" cy="56" r="22" fill="#f6cfa4" stroke="#c98d54" stroke-width="2"/>
    <circle cx="42" cy="54" r="2.8" fill="#4a3220"/><circle cx="58" cy="54" r="2.8" fill="#4a3220"/>
    <path d="M42 66 C47 70, 53 70, 58 66" fill="none" stroke="#4a3220" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="35" cy="62" r="4" fill="#f2a18c" opacity="0.8"/><circle cx="65" cy="62" r="4" fill="#f2a18c" opacity="0.8"/>
    <path d="M26 92 C34 78, 66 78, 74 92 L74 97 L26 97 Z" fill="#b5672a"/>
  </svg>`;
}
