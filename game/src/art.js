// Moonpetal Descent — hand-drawn SVG art: card icons, creatures, map glyphs.
// Everything is inline vector art; the game loads no image files at all.

const ICON_PATHS = {
  seed: '<ellipse cx="12" cy="14" rx="5" ry="7"/><path d="M12 7c0-3 2-4 4-5-0 3-1 5-4 5Z"/>',
  shield: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6Z"/><path d="M12 7v10"/>',
  vine: '<path d="M5 20c8-2 2-8 8-10 4-1 6-4 6-7"/><circle cx="19" cy="4" r="1.6"/><path d="M9 14c-2 0-3-1-4-3 2 0 4 1 4 3Z"/>',
  drop: '<path d="M12 3c3 5 6 8 6 11a6 6 0 1 1-12 0c0-3 3-6 6-11Z"/>',
  lash: '<path d="M4 20C10 14 8 8 14 5l6-2-2 6c-3 6-9 4-14 11Z"/><path d="M4 20l3-1"/>',
  spore: '<circle cx="9" cy="10" r="4"/><circle cx="16" cy="15" r="3"/><circle cx="16" cy="6" r="2"/><circle cx="6" cy="18" r="2"/>',
  shears: '<circle cx="6" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M8 16L20 5M8 8l12 11"/>',
  bark: '<path d="M7 21V8l5-5 5 5v13"/><path d="M12 21V11M9 15h6"/>',
  sap: '<path d="M12 3v10"/><path d="M7 21c0-4 2-6 5-8 3 2 5 4 5 8Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  petal: '<path d="M12 21c-5-4-6-10 0-18 6 8 5 14 0 18Z"/><path d="M12 21c-7 0-10-4-11-10 6 1 10 4 11 10ZM12 21c7 0 10-4 11-10-6 1-10 4-11 10Z"/>',
  root: '<path d="M12 3v7M12 10c0 4-5 4-6 9M12 10c0 5 5 5 6 9M12 10v11"/>',
  leaf: '<path d="M5 19C5 10 10 5 20 4c-1 10-6 15-15 15Z"/><path d="M5 19C8 14 12 10 17 7"/>',
  thorns: '<path d="M12 21V9M12 13l-5-4M12 11l5-5M12 16l-6-2M12 15l6-3"/>',
  bomb: '<circle cx="11" cy="14" r="7"/><path d="M15 8c1-3 3-4 6-4M18 3l1 2M21 6l-2 1"/>',
  bloom: '<circle cx="12" cy="12" r="3"/><path d="M12 9c-1-4 1-6 0-7 3 1 4 4 2 7M15 12c4-1 6 1 7 0-1 3-4 4-7 2M12 15c1 4-1 6 0 7-3-1-4-4-2-7M9 12c-4 1-6-1-7 0 1-3 4-4 7-2"/>',
  cloud: '<path d="M7 18a4 4 0 1 1 1-8 6 6 0 0 1 11 2 4 4 0 0 1-1 6Z"/><circle cx="9" cy="21" r="0.8"/><circle cx="14" cy="21" r="0.8"/>',
  roots: '<path d="M12 2v8M12 10c-4 0-7 3-8 8M12 10c4 0 7 3 8 8M12 10v10M8 14c-2 1-3 3-3 6M16 14c2 1 3 3 3 6"/>',
  scythe: '<path d="M6 21L16 6"/><path d="M16 6c3-2 6-2 7 0-3 1-6 3-8 6"/>',
  moon: '<path d="M20 15A8 8 0 1 1 9 4a6.5 6.5 0 0 0 11 11Z"/>',
  sprout: '<path d="M12 21v-8"/><path d="M12 13C12 9 9 6 4 6c0 5 3 7 8 7ZM12 11c0-4 3-6 8-6 0 5-3 6-8 6Z"/>',
  glass: '<path d="M5 21V10l7-6 7 6v11"/><path d="M5 21h14M12 4v17M5 12h14"/>',
  twin: '<path d="M8 20c-4-3-4-9 0-15 4 6 4 12 0 15ZM16 20c-4-3-4-9 0-15 4 6 4 12 0 15Z"/>',
  veil: '<path d="M4 5c5 3 11 3 16 0v9c-5 3-11 3-16 0Z"/><circle cx="9" cy="11" r="0.8"/><circle cx="15" cy="11" r="0.8"/>',
  eclipse: '<circle cx="12" cy="12" r="6"/><circle cx="15" cy="9" r="5" fill="currentColor" stroke="none" opacity="0.35"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
  heart: '<path d="M12 20C6 15 4 11 6 7c1-2 5-2 6 1 1-3 5-3 6-1 2 4 0 8-6 13Z"/>',
  star: '<path d="M12 3l2.5 6L21 10l-5 4 1.5 7L12 17l-5.5 4L8 14 3 10l6.5-1Z"/>',
  spring: '<path d="M4 18c4-6 12-6 16 0M7 13c3-4 7-4 10 0"/><path d="M12 3v4M9 5l3 2 3-2"/>',
  crown: '<path d="M4 18l-1-9 6 4 3-8 3 8 6-4-1 9Z"/><path d="M4 21h16"/>',
  oak: '<circle cx="12" cy="9" r="6"/><path d="M12 15v6M9 21h6M12 12l-3-2M12 11l3-3"/>',
  trowel: '<path d="M4 20l7-7M11 13l6-6 3 3-6 6Z"/><path d="M17 4l3 3"/>',
  vial: '<path d="M10 3h4M11 3v5l-4 8a3 3 0 0 0 3 4h4a3 3 0 0 0 3-4l-4-8V3"/><path d="M8 15h8"/>',
  pouch: '<path d="M9 4h6l-1 4c3 1 5 4 5 7a7 7 0 1 1-14 0c0-3 2-6 5-7Z"/><path d="M9 8h6"/>',
  can: '<path d="M6 10h10v10H6Z"/><path d="M16 12l5-4M21 8l-1 4M6 13L3 9"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l2 3H4Z"/><circle cx="12" cy="21" r="1.4"/>',
  boots: '<path d="M7 3v10l-3 5h9v-4l-3-2V3Z"/><path d="M16 3v9l4 3v3h-6"/>',
  book: '<path d="M5 4h13v16H5Z"/><path d="M5 4c2 2 2 14 0 16M9 8h6M9 12h6"/>',
  sword: '<path d="M5 19l9-9M14 4l6-1-1 6-7 7-4-4Z"/><path d="M4 15l5 5"/>',
  skull: '<path d="M12 3a7 7 0 0 1 7 7c0 3-2 4-2 7H7c0-3-2-4-2-7a7 7 0 0 1 7-7Z"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/>',
  camp: '<path d="M12 4c2 3 5 5 5 9a5 5 0 1 1-10 0c0-4 3-6 5-9Z"/><path d="M5 21h14"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9 9.5c0-1 6-1 6 1s-6 1-6 3 6 2 6 0"/>',
  gem: '<path d="M7 4h10l4 6-9 10L3 10Z"/><path d="M3 10h18M12 20L8 10l2-6M12 20l4-10-2-6"/>',
  question: '<path d="M9 9a3 3 0 1 1 4 2c-1 0-1 1-1 3"/><circle cx="12" cy="18" r="0.9"/>',
  energy: '<path d="M13 2L5 13h6l-2 9 9-12h-6Z"/>',
  deck: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 8h6M9 12h6"/>',
};

export function icon(name, size = 24, cls = "") {
  const path = ICON_PATHS[name] || ICON_PATHS.seed;
  return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

// Creatures are layered silhouettes in a 200x200 box, tinted by hue.
// Each returns inner SVG; creatureSvg wraps with a soft ground shadow.
const CREATURES = {
  pup: (c, d) => `
    <path d="M55 150 Q50 95 85 78 L70 48 L98 66 Q120 55 142 68 L162 46 L152 80 Q182 98 172 150 Q115 168 55 150Z" fill="${c}"/>
    <path d="M70 110 l-22-8 16 20 M160 108 l24-10-14 22 M105 66 l-6-24 18 16" fill="${d}"/>
    <circle cx="95" cy="112" r="7" fill="#101820"/><circle cx="138" cy="112" r="7" fill="#101820"/>
    <circle cx="97" cy="109" r="2.4" fill="#fff"/><circle cx="140" cy="109" r="2.4" fill="#fff"/>
    <path d="M108 132 q9 7 18 0 l-4 10 h-10Z" fill="#101820"/>
    <path d="M112 142 l3 8 3-8 M124 142 l3 8 3-8" fill="#f4ead2"/>`,
  cap: (c, d) => `
    <path d="M38 96 Q100 18 162 96 Q128 112 100 104 Q72 112 38 96Z" fill="${c}"/>
    <circle cx="76" cy="66" r="10" fill="#f4ead2" opacity="0.85"/><circle cx="122" cy="52" r="7" fill="#f4ead2" opacity="0.85"/>
    <circle cx="140" cy="78" r="6" fill="#f4ead2" opacity="0.7"/>
    <path d="M74 104 h52 l8 52 q-34 12-68 0Z" fill="${d}"/>
    <circle cx="88" cy="128" r="6" fill="#101820"/><circle cx="114" cy="128" r="6" fill="#101820"/>
    <path d="M92 144 q9 5 18 0" stroke="#101820" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="52" cy="122" r="4" fill="${c}"/><circle cx="152" cy="118" r="5" fill="${c}"/><circle cx="162" cy="140" r="3" fill="${c}"/>`,
  moth: (c, d) => `
    <path d="M96 92 Q30 30 22 78 Q16 118 88 116Z" fill="${c}" opacity="0.9"/>
    <path d="M104 92 Q170 30 178 78 Q184 118 112 116Z" fill="${c}" opacity="0.9"/>
    <path d="M92 118 Q44 128 52 156 Q60 178 94 140Z" fill="${d}" opacity="0.85"/>
    <path d="M108 118 Q156 128 148 156 Q140 178 106 140Z" fill="${d}" opacity="0.85"/>
    <circle cx="58" cy="84" r="9" fill="#f4ead2" opacity="0.8"/><circle cx="142" cy="84" r="9" fill="#f4ead2" opacity="0.8"/>
    <ellipse cx="100" cy="118" rx="17" ry="44" fill="${d}"/>
    <circle cx="100" cy="76" r="17" fill="${d}"/>
    <path d="M90 62 Q74 38 56 36 M110 62 Q126 38 144 36" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="93" cy="74" r="4.5" fill="#ffe9a8"/><circle cx="107" cy="74" r="4.5" fill="#ffe9a8"/>`,
  squire: (c, d) => `
    <path d="M100 30 l10 22 h-20Z" fill="${d}"/>
    <path d="M66 78 a34 34 0 0 1 68 0 v26 H66Z" fill="${c}"/>
    <rect x="82" y="76" width="36" height="9" rx="4" fill="#101820"/>
    <path d="M60 108 h80 l8 52 q-48 14-96 0Z" fill="${d}"/>
    <path d="M126 104 l44 12-6 52 q-24-4-34-22Z" fill="${c}"/>
    <path d="M140 122 l16 4 M138 140 l16 4" stroke="#101820" stroke-width="4" opacity="0.45"/>
    <path d="M58 112 L26 148 l10 8 28-30Z" fill="#cfd8dc"/>
    <path d="M72 58 q-16-14-8-30 M128 58 q16-14 8-30" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  heron: (c, d) => `
    <path d="M70 168 Q58 108 96 92 Q130 78 138 104 Q144 140 112 156 L118 176 h-12 l-8-14 q-16 4-28 6Z" fill="${c}"/>
    <path d="M118 96 Q104 58 128 38" stroke="${c}" stroke-width="17" fill="none" stroke-linecap="round"/>
    <circle cx="132" cy="36" r="15" fill="${c}"/>
    <path d="M144 32 L188 46 L146 48Z" fill="${d}"/>
    <circle cx="134" cy="33" r="4" fill="#101820"/>
    <path d="M124 24 q-4-14-16-18 M132 22 q2-14 12-20" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M76 118 q26-16 48-4 q-18 20-48 4Z" fill="${d}" opacity="0.8"/>`,
  golem: (c, d) => `
    <path d="M52 164 L44 96 L66 58 L104 44 L142 60 L158 100 L150 164Z" fill="${c}"/>
    <path d="M66 58 L92 96 L66 128 M104 44 L112 92 L142 60 M92 96 h20 l6 44" stroke="${d}" stroke-width="5" fill="none" opacity="0.65"/>
    <circle cx="84" cy="84" r="6" fill="#ffd166"/><circle cx="122" cy="84" r="6" fill="#ffd166"/>
    <path d="M84 118 h40 l-6 12 h-28Z" fill="#101820" opacity="0.8"/>
    <path d="M44 104 L16 138 l18 14 22-30 M158 104 l28 34-18 14-22-30" fill="${d}"/>
    <path d="M70 50 q6-18 24-20 q-2 16-14 24 M124 48 q14-10 26-2 q-8 12-20 12" fill="#5d8a4a"/>`,
  widow: (c, d) => `
    <path d="M78 108 L30 76 M80 124 L24 118 M82 140 L36 168 M122 108 L170 76 M120 124 L176 118 M118 140 L164 168" stroke="${d}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="128" rx="42" ry="36" fill="${c}"/>
    <circle cx="100" cy="88" r="26" fill="${d}"/>
    <path d="M100 104 l-12 22 h24Z" fill="#f4ead2" opacity="0.9"/>
    <circle cx="88" cy="84" r="5" fill="#ff8fa3"/><circle cx="112" cy="84" r="5" fill="#ff8fa3"/>
    <circle cx="78" cy="96" r="3.4" fill="#ff8fa3"/><circle cx="122" cy="96" r="3.4" fill="#ff8fa3"/>
    <path d="M86 106 l4 14 5-12 M114 106 l-4 14-5-12" fill="#f4ead2"/>`,
  knight: (c, d) => `
    <path d="M100 16 q26 10 22 40 q-12-16-22-18 q-10 2-22 18 q-4-30 22-40Z" fill="#e25563"/>
    <path d="M64 84 a36 38 0 0 1 72 0 v30 H64Z" fill="${c}"/>
    <rect x="78" y="80" width="44" height="10" rx="5" fill="#101820"/>
    <path d="M100 52 v58 M82 96 h36" stroke="${d}" stroke-width="5" opacity="0.7"/>
    <path d="M54 118 h92 l10 48 q-56 16-112 0Z" fill="${d}"/>
    <path d="M142 108 L186 58 l8 8-40 54Z" fill="#cfd8dc"/>
    <path d="M58 122 q-30 6-34 34 q22 8 40-8Z" fill="${c}"/>
    <path d="M70 62 q-22-20-12-42 M130 62 q22-20 12-42" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  gardener: (c, d) => `
    <path d="M100 8 l34 44 H66Z" fill="${d}"/>
    <ellipse cx="100" cy="56" rx="58" ry="10" fill="${d}"/>
    <circle cx="100" cy="86" r="27" fill="#e8dcc0"/>
    <ellipse cx="88" cy="84" rx="6" ry="9" fill="#101820"/><ellipse cx="112" cy="84" rx="6" ry="9" fill="#101820"/>
    <path d="M88 106 q12 6 24 0" stroke="#101820" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M62 118 Q100 102 138 118 L150 178 Q100 192 50 178Z" fill="${c}"/>
    <path d="M62 126 L24 158 M138 126 L172 104" stroke="${c}" stroke-width="15" stroke-linecap="round"/>
    <path d="M172 104 l22-26 M172 104 l28-8" stroke="#cfd8dc" stroke-width="6" stroke-linecap="round"/>
    <circle cx="196" cy="74" r="5" fill="none" stroke="#cfd8dc" stroke-width="4"/>
    <path d="M84 140 q16 10 32 0 M92 158 q8 6 16 0" stroke="${d}" stroke-width="5" fill="none"/>
    <circle cx="100" cy="128" r="7" fill="#ffd166"/>`,
};

export function creatureSvg(art, hue, size = 190) {
  const body = `hsl(${hue} 42% 52%)`;
  const dark = `hsl(${hue} 45% 33%)`;
  const draw = CREATURES[art] || CREATURES.pup;
  return `<svg class="creature" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <ellipse cx="100" cy="182" rx="62" ry="10" fill="#000" opacity="0.35"/>
    ${draw(body, dark)}
  </svg>`;
}

export function playerSvg(size = 170) {
  return `<svg class="creature" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <ellipse cx="100" cy="184" rx="56" ry="9" fill="#000" opacity="0.35"/>
    <path d="M58 62 Q100 34 142 62 Q144 76 100 78 Q56 76 58 62Z" fill="#e9c46a"/>
    <path d="M76 58 Q80 30 100 28 Q120 30 124 58Z" fill="#f2d492"/>
    <circle cx="100" cy="92" r="24" fill="#f0c8a0"/>
    <circle cx="91" cy="90" r="3.6" fill="#263238"/><circle cx="109" cy="90" r="3.6" fill="#263238"/>
    <path d="M92 104 q8 5 16 0" stroke="#263238" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <circle cx="82" cy="100" r="5" fill="#f2a49a" opacity="0.75"/><circle cx="118" cy="100" r="5" fill="#f2a49a" opacity="0.75"/>
    <path d="M64 122 Q100 108 136 122 L144 180 Q100 190 56 180Z" fill="#2a7f76"/>
    <path d="M84 118 h32 l4 34 h-40Z" fill="#f4ead2"/>
    <path d="M64 130 L34 156 M136 130 L164 112" stroke="#2a7f76" stroke-width="14" stroke-linecap="round"/>
    <path d="M164 112 v-26" stroke="#8a5a33" stroke-width="6" stroke-linecap="round"/>
    <circle cx="164" cy="78" r="13" fill="#ffe9a8" opacity="0.9"/>
    <circle cx="164" cy="78" r="20" fill="#ffe9a8" opacity="0.25"/>
    <path d="M94 138 q6-8 12 0 q-6 6-12 0Z" fill="#e25563"/>
  </svg>`;
}
