import {
  CHRISTMAS_DECORATIONS as BASE_CHRISTMAS_DECORATIONS,
  type DecorationDefinition as BaseDecorationDefinition,
} from './christmasDecorations';

export type DecorationCategory =
  | 'christmas'
  | 'new-year'
  | 'floral'
  | 'birthday'
  | 'wedding'
  | 'borders'
  | 'shapes';

export interface LibraryDecoration
  extends Omit<BaseDecorationDefinition, 'category'> {
  category: DecorationCategory;
  tags: string[];
  isFrame?: boolean;
}

export const DECORATION_CATEGORIES: {
  id: 'all' | 'favorites' | DecorationCategory;
  label: string;
}[] = [
  { id: 'all', label: 'All' },
  { id: 'favorites', label: 'Saved' },
  { id: 'christmas', label: 'Christmas' },
  { id: 'new-year', label: 'New Year' },
  { id: 'floral', label: 'Floral' },
  { id: 'birthday', label: 'Birthday' },
  { id: 'wedding', label: 'Wedding' },
  { id: 'borders', label: 'Frames' },
  { id: 'shapes', label: 'Badges & Shapes' },
];

const EXISTING_CHRISTMAS_WITH_TAGS: LibraryDecoration[] =
  BASE_CHRISTMAS_DECORATIONS.map((d) => ({
    ...d,
    category: 'christmas' as const,
    tags: [
      'christmas',
      'holiday',
      'winter',
      'xmas',
      ...d.label.toLowerCase().split(/[\s&]+/),
    ],
  }));

const EXTRA_DECORATIONS: LibraryDecoration[] = [
  // ---- CHRISTMAS (+4 new = 16 total) ----
  {
    id: 'xmas-snowman',
    label: 'Snowman',
    category: 'christmas',
    tags: ['christmas', 'winter', 'snow', 'cute', 'holiday'],
    aspectRatio: 0.78,
    defaultPrimary: '#5D7B93',
    defaultSecondary: '#A82E36',
    viewBox: '0 0 156 200',
    renderBody: (p, s) => `
      <circle cx="78" cy="146" r="40" fill="#F6F5F2" stroke="${p}" stroke-width="3.5"/>
      <circle cx="78" cy="96" r="28" fill="#F6F5F2" stroke="${p}" stroke-width="3.5"/>
      <circle cx="78" cy="56" r="20" fill="#F6F5F2" stroke="${p}" stroke-width="3.5"/>
      <rect x="58" y="34" width="40" height="6" rx="3" fill="${p}"/>
      <rect x="64" y="14" width="28" height="22" rx="3" fill="${p}"/>
      <rect x="64" y="30" width="28" height="5" fill="${s}"/>
      <path d="M56 76 Q78 86 100 76" fill="none" stroke="${s}" stroke-width="9" stroke-linecap="round"/>
      <path d="M92 78 L98 104 L106 98" fill="none" stroke="${s}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="72" cy="52" r="2.6" fill="#2A2624"/><circle cx="84" cy="52" r="2.6" fill="#2A2624"/>
      <polygon points="78,56 96,60 78,63" fill="#D97B29"/>
      <circle cx="78" cy="96" r="3" fill="${p}"/><circle cx="78" cy="110" r="3" fill="${p}"/>
      <circle cx="78" cy="138" r="3.5" fill="${p}"/><circle cx="78" cy="154" r="3.5" fill="${p}"/>
    `,
  },
  {
    id: 'xmas-gift-box',
    label: 'Gift Box',
    category: 'christmas',
    tags: ['christmas', 'gift', 'present', 'birthday', 'celebration'],
    aspectRatio: 1,
    defaultPrimary: '#9E2A32',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <rect x="34" y="84" width="132" height="96" rx="6" fill="${p}"/>
      <rect x="24" y="64" width="152" height="28" rx="5" fill="${p}" stroke="#000000" stroke-opacity="0.12" stroke-width="2"/>
      <rect x="88" y="64" width="24" height="116" fill="${s}"/>
      <rect x="34" y="122" width="132" height="18" fill="${s}" opacity="0.92"/>
      <path d="M100 66 C66 20 32 42 54 62 C68 74 90 66 100 66 Z" fill="${s}"/>
      <path d="M100 66 C134 20 168 42 146 62 C132 74 110 66 100 66 Z" fill="${s}"/>
      <circle cx="100" cy="64" r="9" fill="${s}" stroke="#8C6820" stroke-width="2"/>
    `,
  },
  {
    id: 'xmas-candle',
    label: 'Holiday Candle',
    category: 'christmas',
    tags: ['christmas', 'winter', 'warm', 'light', 'candle'],
    aspectRatio: 0.78,
    defaultPrimary: '#A82E36',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 156 200',
    renderBody: (p, s) => `
      <ellipse cx="78" cy="40" rx="22" ry="26" fill="${s}" opacity="0.22"/>
      <path d="M78 16 C90 36 90 50 78 58 C66 50 66 36 78 16 Z" fill="${s}"/>
      <path d="M78 30 C83 40 83 48 78 53 C73 48 73 40 78 30 Z" fill="#FFF7DC"/>
      <line x1="78" y1="58" x2="78" y2="68" stroke="#2D2622" stroke-width="3"/>
      <rect x="50" y="68" width="56" height="92" rx="6" fill="${p}"/>
      <path d="M50 78 Q64 90 74 78 Q86 94 106 76 L106 70 Q106 66 98 66 L58 66 Q50 66 50 70 Z" fill="#F8F4EC" opacity="0.92"/>
      <path d="M30 162 L126 162 L114 176 L42 176 Z" fill="${s}"/>
      <path d="M44 166 C26 156 16 168 32 182 C46 184 56 176 44 166 Z" fill="#24523A"/>
      <path d="M112 166 C130 156 140 168 124 182 C110 184 100 176 112 166 Z" fill="#24523A"/>
      <circle cx="78" cy="176" r="5" fill="#B82E35"/>
    `,
  },
  {
    id: 'xmas-stocking',
    label: 'Stocking',
    category: 'christmas',
    tags: ['christmas', 'holiday', 'cozy', 'sock'],
    aspectRatio: 0.85,
    defaultPrimary: '#9E2A32',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 170 200',
    renderBody: (p, s) => `
      <path d="M118 22 C132 12 146 24 134 38" fill="none" stroke="${s}" stroke-width="4" stroke-linecap="round"/>
      <path d="M72 52 L134 52 L134 130 C134 162 110 180 78 180 C44 180 28 164 28 144 C28 122 50 116 72 116 Z" fill="${p}"/>
      <rect x="64" y="26" width="78" height="32" rx="10" fill="#F6F2EA" stroke="${s}" stroke-width="3"/>
      <path d="M72 116 C64 116 56 122 54 130" fill="none" stroke="${s}" stroke-width="4" opacity="0.6"/>
      <circle cx="102" cy="84" r="5" fill="${s}"/><circle cx="88" cy="98" r="4" fill="${s}"/><circle cx="116" cy="98" r="4" fill="${s}"/>
    `,
  },

  // ---- NEW YEAR (6) ----
  {
    id: 'ny-champagne',
    label: 'Champagne Flutes',
    category: 'new-year',
    tags: ['new year', 'toast', 'champagne', 'celebration', 'party', 'wedding'],
    aspectRatio: 1.05,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#E7CFA0',
    viewBox: '0 0 210 200',
    renderBody: (p, s) => `
      <g transform="rotate(-14 78 100)">
        <path d="M62 34 L94 34 L88 106 C86 118 70 118 68 106 Z" fill="${s}" opacity="0.65" stroke="${p}" stroke-width="3.5"/>
        <path d="M65 62 L91 62 L88 105 C86 116 70 116 68 105 Z" fill="${p}" opacity="0.55"/>
        <line x1="78" y1="116" x2="78" y2="168" stroke="${p}" stroke-width="4"/>
        <ellipse cx="78" cy="170" rx="22" ry="5" fill="${p}"/>
      </g>
      <g transform="rotate(14 132 100)">
        <path d="M116 34 L148 34 L142 106 C140 118 124 118 122 106 Z" fill="${s}" opacity="0.65" stroke="${p}" stroke-width="3.5"/>
        <path d="M119 62 L145 62 L142 105 C140 116 124 116 122 105 Z" fill="${p}" opacity="0.55"/>
        <line x1="132" y1="116" x2="132" y2="168" stroke="${p}" stroke-width="4"/>
        <ellipse cx="132" cy="170" rx="22" ry="5" fill="${p}"/>
      </g>
      <circle cx="105" cy="24" r="4.5" fill="${p}"/>
      <circle cx="96" cy="40" r="3" fill="${s}"/><circle cx="116" cy="36" r="3.5" fill="${p}"/>
      <polygon points="105,6 108,16 118,19 108,22 105,32 102,22 92,19 102,16" fill="${p}"/>
    `,
  },
  {
    id: 'ny-fireworks',
    label: 'Fireworks Burst',
    category: 'new-year',
    tags: ['new year', 'fireworks', 'celebration', 'sparkle', 'gold'],
    aspectRatio: 1,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#233142',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <g stroke="${p}" stroke-width="3.5" stroke-linecap="round">
        <line x1="100" y1="18" x2="100" y2="62"/><line x1="100" y1="138" x2="100" y2="182"/>
        <line x1="18" y1="100" x2="62" y2="100"/><line x1="138" y1="100" x2="182" y2="100"/>
        <line x1="42" y1="42" x2="72" y2="72"/><line x1="128" y1="128" x2="158" y2="158"/>
        <line x1="158" y1="42" x2="128" y2="72"/><line x1="72" y1="128" x2="42" y2="158"/>
      </g>
      <g stroke="${s}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 8">
        <line x1="68" y1="26" x2="86" y2="74"/><line x1="132" y1="26" x2="114" y2="74"/>
        <line x1="26" y1="68" x2="74" y2="86"/><line x1="174" y1="68" x2="126" y2="86"/>
        <line x1="26" y1="132" x2="74" y2="114"/><line x1="174" y1="132" x2="126" y2="114"/>
        <line x1="68" y1="174" x2="86" y2="126"/><line x1="132" y1="174" x2="114" y2="126"/>
      </g>
      <circle cx="100" cy="100" r="8" fill="${p}"/>
      <g fill="${p}">
        <circle cx="100" cy="12" r="4"/><circle cx="100" cy="188" r="4"/><circle cx="12" cy="100" r="4"/><circle cx="188" cy="100" r="4"/>
        <circle cx="38" cy="38" r="3.5"/><circle cx="162" cy="38" r="3.5"/><circle cx="38" cy="162" r="3.5"/><circle cx="162" cy="162" r="3.5"/>
      </g>
    `,
  },
  {
    id: 'ny-clock',
    label: 'Midnight Clock',
    category: 'new-year',
    tags: ['new year', 'midnight', 'clock', 'elegant', 'classic'],
    aspectRatio: 1,
    defaultPrimary: '#1E2A38',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <circle cx="100" cy="100" r="78" fill="none" stroke="${s}" stroke-width="5"/>
      <circle cx="100" cy="100" r="68" fill="#FAF8F4" stroke="${p}" stroke-width="2.5"/>
      <g stroke="${p}" stroke-width="4" stroke-linecap="round">
        <line x1="100" y1="40" x2="100" y2="52"/><line x1="100" y1="148" x2="100" y2="160"/>
        <line x1="40" y1="100" x2="52" y2="100"/><line x1="148" y1="100" x2="160" y2="100"/>
      </g>
      <g fill="${s}">
        <circle cx="130" cy="48" r="3"/><circle cx="152" cy="70" r="3"/>
        <circle cx="152" cy="130" r="3"/><circle cx="130" cy="152" r="3"/>
        <circle cx="70" cy="152" r="3"/><circle cx="48" cy="130" r="3"/>
        <circle cx="48" cy="70" r="3"/><circle cx="70" cy="48" r="3"/>
      </g>
      <line x1="100" y1="100" x2="100" y2="54" stroke="${p}" stroke-width="5" stroke-linecap="round"/>
      <line x1="100" y1="100" x2="90" y2="62" stroke="${s}" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="100" cy="100" r="6" fill="${s}"/>
    `,
  },
  {
    id: 'ny-garland',
    label: 'Festive Garland',
    category: 'new-year',
    tags: ['new year', 'birthday', 'banner', 'garland', 'party'],
    aspectRatio: 2.5,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#1E2A38',
    viewBox: '0 0 300 120',
    renderBody: (p, s) => `
      <path d="M8 22 Q150 96 292 22" fill="none" stroke="${p}" stroke-width="3"/>
      <polygon points="34,35 66,48 44,82" fill="${s}"/>
      <polygon points="78,52 112,60 90,94" fill="${p}"/>
      <polygon points="124,62 158,64 140,100" fill="${s}"/>
      <polygon points="170,62 204,56 190,94" fill="${p}"/>
      <polygon points="216,52 250,40 242,80" fill="${s}"/>
      <circle cx="150" cy="24" r="4" fill="${p}"/><circle cx="110" cy="20" r="3" fill="${s}"/><circle cx="192" cy="20" r="3" fill="${s}"/>
    `,
  },
  {
    id: 'ny-confetti-swirl',
    label: 'Gold Confetti Swirl',
    category: 'new-year',
    tags: ['new year', 'birthday', 'confetti', 'gold', 'celebration'],
    aspectRatio: 1.8,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#E3C98D',
    viewBox: '0 0 270 150',
    renderBody: (p, s) => `
      <path d="M18 112 Q78 24 136 78 T252 46" fill="none" stroke="${p}" stroke-width="2.5" stroke-dasharray="6 6" opacity="0.65"/>
      <g fill="${p}">
        <rect x="40" y="34" width="12" height="5" rx="2" transform="rotate(28 46 36)"/>
        <rect x="116" y="18" width="14" height="5" rx="2" transform="rotate(-18 123 20)"/>
        <rect x="194" y="96" width="12" height="5" rx="2" transform="rotate(42 200 98)"/>
        <circle cx="72" cy="112" r="5"/><circle cx="164" cy="40" r="4.5"/><circle cx="232" cy="76" r="5"/>
        <polygon points="94,58 98,66 106,68 98,70 94,78 90,70 82,68 90,66"/>
      </g>
      <g fill="${s}">
        <circle cx="28" cy="74" r="4"/><circle cx="142" cy="108" r="5.5"/><circle cx="212" cy="28" r="4"/>
        <rect x="166" y="112" width="10" height="4" rx="2" transform="rotate(-34 171 114)"/>
        <rect x="240" y="116" width="10" height="4" rx="2" transform="rotate(14 245 118)"/>
        <polygon points="194,54 197,61 204,63 197,65 194,72 191,65 184,63 191,61"/>
      </g>
    `,
  },
  {
    id: 'ny-crest-star',
    label: 'Starburst Crest',
    category: 'new-year',
    tags: ['new year', 'crest', 'star', 'minimal', 'gold'],
    aspectRatio: 1,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#1E2A38',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <circle cx="100" cy="100" r="76" fill="none" stroke="${p}" stroke-width="2" opacity="0.65"/>
      <circle cx="100" cy="100" r="64" fill="none" stroke="${s}" stroke-width="1.2" stroke-dasharray="4 4"/>
      <polygon points="100,26 110,82 162,62 118,100 162,138 110,118 100,174 90,118 38,138 82,100 38,62 90,82" fill="${p}" opacity="0.88"/>
      <circle cx="100" cy="100" r="14" fill="#FFFFFF" stroke="${p}" stroke-width="3"/>
      <circle cx="100" cy="100" r="5" fill="${s}"/>
    `,
  },

  // ---- FLORAL & BOTANICAL (8) ----
  {
    id: 'floral-rose',
    label: 'Botanical Rose',
    category: 'floral',
    tags: ['floral', 'rose', 'romantic', 'wedding', 'flower', 'love'],
    aspectRatio: 0.9,
    defaultPrimary: '#9E3142',
    defaultSecondary: '#3E5E47',
    viewBox: '0 0 180 200',
    renderBody: (p, s) => `
      <path d="M90 112 Q88 154 90 190" fill="none" stroke="${s}" stroke-width="5" stroke-linecap="round"/>
      <path d="M90 148 C62 134 40 144 34 164 C56 168 78 162 90 148 Z" fill="${s}"/>
      <path d="M90 160 C118 144 140 154 146 174 C124 178 102 172 90 160 Z" fill="${s}" opacity="0.9"/>
      <circle cx="90" cy="76" r="46" fill="${p}" opacity="0.92"/>
      <path d="M58 64 C56 38 88 26 112 42 C136 58 130 96 102 108 C72 118 46 92 58 64 Z" fill="#FFFFFF" opacity="0.12"/>
      <path d="M68 74 C68 54 94 46 108 60 C122 74 114 96 94 98 C78 100 68 88 68 74 Z" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M78 76 C78 64 96 62 102 74 C106 84 94 90 86 84" fill="none" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="3.2" stroke-linecap="round"/>
    `,
  },
  {
    id: 'floral-peony',
    label: 'Soft Peony',
    category: 'floral',
    tags: ['floral', 'peony', 'romantic', 'pink', 'flower', 'birthday'],
    aspectRatio: 1,
    defaultPrimary: '#C97B84',
    defaultSecondary: '#D8B15D',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <g fill="${p}" opacity="0.72">
        <ellipse cx="100" cy="58" rx="34" ry="26"/><ellipse cx="100" cy="142" rx="34" ry="26"/>
        <ellipse cx="58" cy="100" rx="26" ry="34"/><ellipse cx="142" cy="100" rx="26" ry="34"/>
      </g>
      <g fill="${p}" opacity="0.88" transform="rotate(45 100 100)">
        <ellipse cx="100" cy="64" rx="28" ry="22"/><ellipse cx="100" cy="136" rx="28" ry="22"/>
        <ellipse cx="64" cy="100" rx="22" ry="28"/><ellipse cx="136" cy="100" rx="22" ry="28"/>
      </g>
      <circle cx="100" cy="100" r="24" fill="${p}"/>
      <circle cx="100" cy="100" r="14" fill="${s}"/>
      <g fill="#FFFFFF" opacity="0.65">
        <circle cx="94" cy="96" r="2.2"/><circle cx="106" cy="95" r="2"/><circle cx="101" cy="106" r="2.4"/>
      </g>
    `,
  },
  {
    id: 'floral-eucalyptus',
    label: 'Eucalyptus Sprig',
    category: 'floral',
    tags: ['floral', 'botanical', 'leaf', 'green', 'minimal', 'wedding'],
    aspectRatio: 0.72,
    defaultPrimary: '#52735D',
    defaultSecondary: '#8BA693',
    viewBox: '0 0 144 200',
    renderBody: (p, s) => `
      <path d="M72 190 Q66 108 76 16" fill="none" stroke="${p}" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="46" cy="152" rx="20" ry="13" transform="rotate(-24 46 152)" fill="${p}"/>
      <ellipse cx="96" cy="142" rx="20" ry="13" transform="rotate(20 96 142)" fill="${s}"/>
      <ellipse cx="44" cy="116" rx="18" ry="12" transform="rotate(-28 44 116)" fill="${s}"/>
      <ellipse cx="98" cy="104" rx="19" ry="12" transform="rotate(24 98 104)" fill="${p}"/>
      <ellipse cx="48" cy="80" rx="16" ry="11" transform="rotate(-24 48 80)" fill="${p}"/>
      <ellipse cx="96" cy="68" rx="16" ry="11" transform="rotate(26 96 68)" fill="${s}"/>
      <ellipse cx="56" cy="46" rx="13" ry="9" transform="rotate(-32 56 46)" fill="${s}"/>
      <ellipse cx="92" cy="36" rx="13" ry="9" transform="rotate(30 92 36)" fill="${p}"/>
      <ellipse cx="76" cy="18" rx="10" ry="12" fill="${p}"/>
    `,
  },
  {
    id: 'floral-laurel',
    label: 'Laurel Wreath',
    category: 'floral',
    tags: ['floral', 'botanical', 'wreath', 'wedding', 'gold', 'elegant'],
    aspectRatio: 1.05,
    defaultPrimary: '#3F624D',
    defaultSecondary: '#B8892D',
    viewBox: '0 0 210 200',
    renderBody: (p, s) => `
      <path d="M90 172 C34 156 26 78 72 30" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M120 172 C176 156 184 78 138 30" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round"/>
      <g fill="${p}">
        <ellipse cx="52" cy="144" rx="12" ry="6" transform="rotate(32 52 144)"/>
        <ellipse cx="38" cy="116" rx="12" ry="6" transform="rotate(56 38 116)"/>
        <ellipse cx="36" cy="86" rx="12" ry="6" transform="rotate(84 36 86)"/>
        <ellipse cx="48" cy="58" rx="11" ry="5.5" transform="rotate(116 48 58)"/>
        <ellipse cx="68" cy="38" rx="10" ry="5" transform="rotate(140 68 38)"/>
        <ellipse cx="158" cy="144" rx="12" ry="6" transform="rotate(-32 158 144)"/>
        <ellipse cx="172" cy="116" rx="12" ry="6" transform="rotate(-56 172 116)"/>
        <ellipse cx="174" cy="86" rx="12" ry="6" transform="rotate(-84 174 86)"/>
        <ellipse cx="162" cy="58" rx="11" ry="5.5" transform="rotate(-116 162 58)"/>
        <ellipse cx="142" cy="38" rx="10" ry="5" transform="rotate(-140 142 38)"/>
      </g>
      <path d="M90 172 Q105 162 120 172" fill="none" stroke="${s}" stroke-width="3"/>
      <circle cx="105" cy="170" r="5" fill="${s}"/>
    `,
  },
  {
    id: 'floral-wildflower',
    label: 'Wildflower Trio',
    category: 'floral',
    tags: ['floral', 'spring', 'daisy', 'flower', 'cheerful'],
    aspectRatio: 1.2,
    defaultPrimary: '#C68B59',
    defaultSecondary: '#4E6E58',
    viewBox: '0 0 240 200',
    renderBody: (p, s) => `
      <g stroke="${s}" stroke-width="4" stroke-linecap="round" fill="none">
        <path d="M68 186 Q76 132 62 76"/><path d="M120 186 Q118 118 122 54"/><path d="M174 186 Q162 132 182 84"/>
      </g>
      <g fill="${p}">
        <circle cx="62" cy="58" r="9"/><circle cx="48" cy="70" r="9"/><circle cx="76" cy="70" r="9"/><circle cx="56" cy="86" r="9"/><circle cx="68" cy="86" r="9"/>
        <circle cx="122" cy="34" r="10"/><circle cx="104" cy="48" r="10"/><circle cx="140" cy="48" r="10"/><circle cx="112" cy="66" r="10"/><circle cx="132" cy="66" r="10"/>
        <circle cx="182" cy="68" r="8.5"/><circle cx="168" cy="80" r="8.5"/><circle cx="196" cy="80" r="8.5"/><circle cx="174" cy="94" r="8.5"/><circle cx="190" cy="94" r="8.5"/>
      </g>
      <g fill="#F6E2A2">
        <circle cx="62" cy="74" r="8"/><circle cx="122" cy="52" r="9.5"/><circle cx="182" cy="82" r="7.5"/>
      </g>
    `,
  },
  {
    id: 'floral-olive',
    label: 'Olive Branch',
    category: 'floral',
    tags: ['floral', 'botanical', 'leaf', 'peace', 'minimal', 'elegant'],
    aspectRatio: 1.6,
    defaultPrimary: '#5A6E58',
    defaultSecondary: '#B8892D',
    viewBox: '0 0 280 175',
    renderBody: (p, s) => `
      <path d="M22 142 Q128 96 258 42" fill="none" stroke="${s}" stroke-width="3.5" stroke-linecap="round"/>
      <g fill="${p}">
        <path d="M74 120 C58 92 70 68 82 64 C90 88 86 110 74 120 Z"/>
        <path d="M98 110 C120 112 136 132 134 148 C112 140 96 126 98 110 Z"/>
        <path d="M128 96 C112 68 122 44 134 38 C144 62 140 84 128 96 Z"/>
        <path d="M158 84 C180 86 196 104 196 118 C174 112 158 98 158 84 Z"/>
        <path d="M190 70 C178 44 188 24 198 18 C206 40 202 58 190 70 Z"/>
        <path d="M220 58 C240 58 256 72 256 84 C236 80 222 70 220 58 Z"/>
      </g>
      <circle cx="110" cy="108" r="7" fill="#3D4B3B"/>
      <circle cx="176" cy="78" r="6.5" fill="#3D4B3B"/>
    `,
  },
  {
    id: 'floral-fern',
    label: 'Pressed Fern',
    category: 'floral',
    tags: ['floral', 'botanical', 'fern', 'green', 'minimal'],
    aspectRatio: 0.72,
    defaultPrimary: '#3D5C48',
    defaultSecondary: '#6F8F77',
    viewBox: '0 0 144 200',
    renderBody: (p, s) => `
      <path d="M72 190 Q70 100 74 14" fill="none" stroke="${p}" stroke-width="3" stroke-linecap="round"/>
      <g fill="${p}">
        <ellipse cx="48" cy="160" rx="22" ry="6" transform="rotate(-18 48 160)"/>
        <ellipse cx="96" cy="160" rx="22" ry="6" transform="rotate(18 96 160)"/>
        <ellipse cx="46" cy="134" rx="24" ry="6" transform="rotate(-20 46 134)"/>
        <ellipse cx="98" cy="134" rx="24" ry="6" transform="rotate(20 98 134)"/>
        <ellipse cx="48" cy="108" rx="22" ry="5.5" transform="rotate(-22 48 108)"/>
        <ellipse cx="96" cy="108" rx="22" ry="5.5" transform="rotate(22 96 108)"/>
      </g>
      <g fill="${s}">
        <ellipse cx="52" cy="82" rx="18" ry="5" transform="rotate(-24 52 82)"/>
        <ellipse cx="92" cy="82" rx="18" ry="5" transform="rotate(24 92 82)"/>
        <ellipse cx="56" cy="58" rx="14" ry="4.5" transform="rotate(-26 56 58)"/>
        <ellipse cx="88" cy="58" rx="14" ry="4.5" transform="rotate(26 88 58)"/>
        <ellipse cx="62" cy="36" rx="10" ry="3.5" transform="rotate(-28 62 36)"/>
        <ellipse cx="82" cy="36" rx="10" ry="3.5" transform="rotate(28 82 36)"/>
      </g>
    `,
  },
  {
    id: 'floral-blossom',
    label: 'Cherry Blossom',
    category: 'floral',
    tags: ['floral', 'spring', 'blossom', 'pink', 'flower'],
    aspectRatio: 1,
    defaultPrimary: '#D48A98',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <g fill="${p}">
        <ellipse cx="100" cy="54" rx="22" ry="34"/>
        <ellipse cx="144" cy="86" rx="22" ry="34" transform="rotate(72 144 86)"/>
        <ellipse cx="128" cy="138" rx="22" ry="34" transform="rotate(144 128 138)"/>
        <ellipse cx="72" cy="138" rx="22" ry="34" transform="rotate(216 72 138)"/>
        <ellipse cx="56" cy="86" rx="22" ry="34" transform="rotate(288 56 86)"/>
      </g>
      <circle cx="100" cy="100" r="14" fill="${s}"/>
      <g stroke="#FFFFFF" stroke-width="2" stroke-opacity="0.7" stroke-linecap="round">
        <line x1="100" y1="86" x2="100" y2="66"/><line x1="112" y1="94" x2="128" y2="86"/>
        <line x1="108" y1="110" x2="120" y2="124"/><line x1="92" y1="110" x2="80" y2="124"/>
        <line x1="88" y1="94" x2="72" y2="86"/>
      </g>
    `,
  },

  // ---- BIRTHDAY (6) ----
  {
    id: 'bday-balloons',
    label: 'Balloon Bouquet',
    category: 'birthday',
    tags: ['birthday', 'balloons', 'party', 'celebration', 'kids', 'colorful'],
    aspectRatio: 0.9,
    defaultPrimary: '#C59A43',
    defaultSecondary: '#C96A6B',
    viewBox: '0 0 180 200',
    renderBody: (p, s) => `
      <g stroke="#8C7E6D" stroke-width="2" fill="none">
        <path d="M56 106 Q72 150 90 190"/><path d="M90 88 Q90 140 90 190"/><path d="M124 106 Q108 150 90 190"/>
      </g>
      <ellipse cx="56" cy="74" rx="26" ry="33" fill="${s}" opacity="0.92"/>
      <ellipse cx="124" cy="76" rx="26" ry="33" fill="#6F8FA8" opacity="0.9"/>
      <ellipse cx="90" cy="54" rx="29" ry="36" fill="${p}"/>
      <g fill="#FFFFFF" opacity="0.32">
        <ellipse cx="47" cy="60" rx="6" ry="11" transform="rotate(20 47 60)"/>
        <ellipse cx="80" cy="40" rx="6.5" ry="12" transform="rotate(20 80 40)"/>
        <ellipse cx="115" cy="62" rx="6" ry="11" transform="rotate(20 115 62)"/>
      </g>
      <circle cx="90" cy="186" r="4" fill="${p}"/>
    `,
  },
  {
    id: 'bday-cake',
    label: 'Birthday Cake',
    category: 'birthday',
    tags: ['birthday', 'cake', 'candles', 'party', 'celebration'],
    aspectRatio: 1,
    defaultPrimary: '#C97B84',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <ellipse cx="100" cy="176" rx="80" ry="12" fill="${s}" opacity="0.85"/>
      <rect x="34" y="118" width="132" height="54" rx="8" fill="${p}"/>
      <rect x="56" y="76" width="88" height="44" rx="8" fill="#F8F1E7" stroke="${s}" stroke-width="2.5"/>
      <path d="M34 128 Q50 144 66 128 Q82 144 100 128 Q118 144 134 128 Q150 144 166 128 L166 120 Q166 116 158 116 L42 116 Q34 116 34 120 Z" fill="#FFFFFF" opacity="0.88"/>
      <rect x="74" y="48" width="8" height="28" rx="3" fill="${s}"/>
      <rect x="96" y="44" width="8" height="32" rx="3" fill="${p}"/>
      <rect x="118" y="48" width="8" height="28" rx="3" fill="${s}"/>
      <path d="M78 28 C84 38 84 44 78 48 C72 44 72 38 78 28 Z" fill="#E8A234"/>
      <path d="M100 22 C106 32 106 38 100 42 C94 38 94 32 100 22 Z" fill="#E8A234"/>
      <path d="M122 28 C128 38 128 44 122 48 C116 44 116 38 122 28 Z" fill="#E8A234"/>
    `,
  },
  {
    id: 'bday-cupcake',
    label: 'Cupcake',
    category: 'birthday',
    tags: ['birthday', 'cupcake', 'sweet', 'kids', 'party'],
    aspectRatio: 0.86,
    defaultPrimary: '#C96A6B',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 172 200',
    renderBody: (p, s) => `
      <path d="M42 116 L130 116 L118 180 L54 180 Z" fill="${s}"/>
      <g stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3">
        <line x1="68" y1="116" x2="72" y2="180"/><line x1="86" y1="116" x2="86" y2="180"/><line x1="104" y1="116" x2="100" y2="180"/>
      </g>
      <path d="M32 116 C32 82 54 74 64 74 C66 54 106 54 108 74 C118 74 140 82 140 116 Z" fill="${p}"/>
      <circle cx="86" cy="48" r="14" fill="#B82E35"/>
      <path d="M88 34 Q96 18 110 16" fill="none" stroke="#3E5E47" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="60" cy="96" r="4" fill="#FFF7DC"/><circle cx="102" cy="88" r="4" fill="#FFF7DC"/><circle cx="116" cy="102" r="3.5" fill="${s}"/>
    `,
  },
  {
    id: 'bday-crown',
    label: 'Celebration Crown',
    category: 'birthday',
    tags: ['birthday', 'crown', 'gold', 'celebration', 'royal'],
    aspectRatio: 1.35,
    defaultPrimary: '#C59A43',
    defaultSecondary: '#2C3E50',
    viewBox: '0 0 270 200',
    renderBody: (p, s) => `
      <path d="M32 152 L22 66 L82 104 L135 38 L188 104 L248 66 L238 152 Z" fill="${p}"/>
      <rect x="30" y="148" width="210" height="22" rx="6" fill="${p}" stroke="#8C6820" stroke-width="3"/>
      <circle cx="22" cy="60" r="10" fill="${p}"/><circle cx="135" cy="30" r="12" fill="${p}"/><circle cx="248" cy="60" r="10" fill="${p}"/>
      <circle cx="84" cy="159" r="6" fill="${s}"/><circle cx="135" cy="159" r="7" fill="${s}"/><circle cx="186" cy="159" r="6" fill="${s}"/>
    `,
  },
  {
    id: 'bday-party-hat',
    label: 'Party Hat',
    category: 'birthday',
    tags: ['birthday', 'party', 'hat', 'kids', 'colorful', 'fun'],
    aspectRatio: 0.78,
    defaultPrimary: '#3D7A8C',
    defaultSecondary: '#E3A83B',
    viewBox: '0 0 156 200',
    renderBody: (p, s) => `
      <polygon points="78,28 134,174 22,174" fill="${p}"/>
      <path d="M58 80 Q78 88 98 80" fill="none" stroke="${s}" stroke-width="9"/>
      <path d="M40 128 Q78 140 116 128" fill="none" stroke="${s}" stroke-width="10"/>
      <circle cx="78" cy="24" r="15" fill="${s}"/>
      <circle cx="64" cy="108" r="5" fill="#FFFFFF" opacity="0.85"/><circle cx="94" cy="110" r="4.5" fill="#FFFFFF" opacity="0.85"/>
      <circle cx="58" cy="156" r="5" fill="#FFFFFF" opacity="0.85"/><circle cx="100" cy="156" r="5" fill="#FFFFFF" opacity="0.85"/>
    `,
  },
  {
    id: 'bday-confetti-burst',
    label: 'Colorful Confetti',
    category: 'birthday',
    tags: ['birthday', 'confetti', 'colorful', 'party', 'kids'],
    aspectRatio: 1.5,
    defaultPrimary: '#D46A6A',
    defaultSecondary: '#4E8CA6',
    viewBox: '0 0 240 160',
    renderBody: (p, s) => `
      <circle cx="34" cy="40" r="7" fill="${p}"/><circle cx="198" cy="42" r="8" fill="${s}"/>
      <circle cx="118" cy="126" r="7" fill="#E3A83B"/><circle cx="62" cy="118" r="5.5" fill="${s}"/>
      <rect x="82" y="26" width="16" height="7" rx="3" fill="#E3A83B" transform="rotate(24 90 30)"/>
      <rect x="148" y="64" width="16" height="7" rx="3" fill="${p}" transform="rotate(-32 156 68)"/>
      <rect x="176" y="114" width="16" height="7" rx="3" fill="#5A9A6E" transform="rotate(18 184 118)"/>
      <rect x="28" y="92" width="14" height="6" rx="3" fill="#5A9A6E" transform="rotate(-24 35 95)"/>
      <polygon points="122,42 126,52 136,54 126,56 122,66 118,56 108,54 118,52" fill="${s}"/>
      <polygon points="88,82 91,89 98,91 91,93 88,100 85,93 78,91 85,89" fill="${p}"/>
    `,
  },

  // ---- WEDDING & ANNIVERSARY (6) ----
  {
    id: 'wed-rings',
    label: 'Interlocking Rings',
    category: 'wedding',
    tags: ['wedding', 'anniversary', 'rings', 'love', 'gold', 'marriage'],
    aspectRatio: 1.45,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#D8C292',
    viewBox: '0 0 260 180',
    renderBody: (p, s) => `
      <circle cx="102" cy="96" r="52" fill="none" stroke="${p}" stroke-width="10"/>
      <circle cx="158" cy="96" r="52" fill="none" stroke="${s}" stroke-width="10"/>
      <path d="M126 52 A52 52 0 0 1 154 92" fill="none" stroke="${p}" stroke-width="10" stroke-linecap="round"/>
      <polygon points="158,28 168,42 158,52 148,42" fill="#FFFFFF" stroke="${p}" stroke-width="3"/>
    `,
  },
  {
    id: 'wed-heart',
    label: 'Botanical Heart',
    category: 'wedding',
    tags: ['wedding', 'anniversary', 'heart', 'love', 'romantic'],
    aspectRatio: 1.1,
    defaultPrimary: '#A63A4B',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 220 200',
    renderBody: (p, s) => `
      <path d="M110 174 C56 134 26 98 26 66 C26 42 46 24 70 24 C86 24 102 34 110 48 C118 34 134 24 150 24 C174 24 194 42 194 66 C194 98 164 134 110 174 Z" fill="none" stroke="${s}" stroke-width="4.5"/>
      <path d="M110 158 C66 124 42 94 42 68 C42 50 56 38 72 38 C86 38 98 48 110 62 C122 48 134 38 148 38 C164 38 178 50 178 68 C178 94 154 124 110 158 Z" fill="${p}" opacity="0.9"/>
    `,
  },
  {
    id: 'wed-dove',
    label: 'Peace Dove',
    category: 'wedding',
    tags: ['wedding', 'peace', 'dove', 'bird', 'elegant', 'white'],
    aspectRatio: 1.4,
    defaultPrimary: '#4F6272',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 280 200',
    renderBody: (p, s) => `
      <path d="M168 92 C148 40 100 18 54 32 C76 54 78 72 64 92 C98 106 112 114 108 138 C76 142 54 152 38 166 C76 168 106 164 128 146 C158 146 184 128 198 102 C210 92 222 92 232 98 C228 80 212 68 194 74 C182 78 174 84 168 92 Z" fill="${p}"/>
      <circle cx="204" cy="84" r="3.5" fill="#FFFFFF"/>
      <path d="M226 92 Q246 82 260 66" fill="none" stroke="${s}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="242" cy="76" rx="7" ry="3.5" transform="rotate(-32 242 76)" fill="${s}"/>
      <ellipse cx="252" cy="64" rx="6" ry="3" transform="rotate(-24 252 64)" fill="${s}"/>
    `,
  },
  {
    id: 'wed-swirl',
    label: 'Calligraphic Swirl',
    category: 'wedding',
    tags: ['wedding', 'divider', 'swirl', 'flourish', 'elegant', 'minimal'],
    aspectRatio: 3.2,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#57534E',
    viewBox: '0 0 320 100',
    renderBody: (p, s) => `
      <path d="M20 50 Q86 16 140 50 Q160 62 180 50 Q234 16 300 50" fill="none" stroke="${p}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M58 56 Q102 82 146 54" fill="none" stroke="${s}" stroke-width="1.8" opacity="0.7" stroke-linecap="round"/>
      <path d="M262 56 Q218 82 174 54" fill="none" stroke="${s}" stroke-width="1.8" opacity="0.7" stroke-linecap="round"/>
      <polygon points="160,36 168,50 160,64 152,50" fill="${p}"/>
      <circle cx="20" cy="50" r="4" fill="${p}"/><circle cx="300" cy="50" r="4" fill="${p}"/>
    `,
  },
  {
    id: 'wed-monogram-wreath',
    label: 'Monogram Oval',
    category: 'wedding',
    tags: ['wedding', 'anniversary', 'frame', 'oval', 'monogram', 'elegant'],
    aspectRatio: 0.85,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#4E6254',
    viewBox: '0 0 170 200',
    renderBody: (p, s) => `
      <ellipse cx="85" cy="100" rx="64" ry="82" fill="none" stroke="${p}" stroke-width="3"/>
      <ellipse cx="85" cy="100" rx="56" ry="74" fill="none" stroke="${p}" stroke-width="1.2" opacity="0.7"/>
      <g fill="${s}">
        <ellipse cx="32" cy="148" rx="10" ry="5" transform="rotate(30 32 148)"/>
        <ellipse cx="22" cy="122" rx="10" ry="5" transform="rotate(64 22 122)"/>
        <ellipse cx="138" cy="148" rx="10" ry="5" transform="rotate(-30 138 148)"/>
        <ellipse cx="148" cy="122" rx="10" ry="5" transform="rotate(-64 148 122)"/>
      </g>
      <circle cx="85" cy="18" r="5" fill="${p}"/><circle cx="85" cy="182" r="5" fill="${p}"/>
    `,
  },
  {
    id: 'wed-heart-duo',
    label: 'Delicate Hearts',
    category: 'wedding',
    tags: ['wedding', 'anniversary', 'love', 'romantic', 'minimal'],
    aspectRatio: 1.35,
    defaultPrimary: '#B84A5A',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 270 200',
    renderBody: (p, s) => `
      <path d="M104 162 C62 128 38 100 38 74 C38 56 52 44 68 44 C82 44 96 52 104 66 C112 52 126 44 140 44 C156 44 170 56 170 74 C170 100 146 128 104 162 Z" fill="${p}" opacity="0.88"/>
      <path d="M180 128 C154 106 138 88 138 72 C138 60 148 52 159 52 C168 52 175 58 180 66 C185 58 192 52 201 52 C212 52 222 60 222 72 C222 88 206 106 180 128 Z" fill="none" stroke="${s}" stroke-width="5"/>
    `,
  },

  // ---- BORDERS, FRAMES & CORNERS (6) ----
  {
    id: 'frame-art-deco-corner',
    label: 'Art Deco Corner',
    category: 'borders',
    tags: ['frame', 'border', 'corner', 'gold', 'art deco', 'new year', 'elegant'],
    aspectRatio: 1,
    isFrame: true,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#1C1917',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <path d="M16 184 L16 16 L184 16" fill="none" stroke="${p}" stroke-width="5"/>
      <path d="M30 156 L30 30 L156 30" fill="none" stroke="${s}" stroke-width="2.2" opacity="0.8"/>
      <path d="M44 128 L44 44 L128 44" fill="none" stroke="${p}" stroke-width="1.6"/>
      <polygon points="16,16 54,16 16,54" fill="${p}" opacity="0.85"/>
      <circle cx="44" cy="44" r="5" fill="${s}"/>
    `,
  },
  {
    id: 'frame-double-hairline',
    label: 'Classic Frame',
    category: 'borders',
    tags: ['frame', 'border', 'minimal', 'elegant', 'wedding', 'christmas'],
    aspectRatio: 1.54,
    isFrame: true,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#D8CEBC',
    viewBox: '0 0 308 200',
    renderBody: (p, s) => `
      <rect x="8" y="8" width="292" height="184" fill="none" stroke="${p}" stroke-width="3"/>
      <rect x="18" y="18" width="272" height="164" fill="none" stroke="${s}" stroke-width="2"/>
      <g fill="${p}">
        <rect x="4" y="4" width="10" height="10"/><rect x="294" y="4" width="10" height="10"/>
        <rect x="4" y="186" width="10" height="10"/><rect x="294" y="186" width="10" height="10"/>
      </g>
    `,
  },
  {
    id: 'frame-arch',
    label: 'Arch Border',
    category: 'borders',
    tags: ['frame', 'border', 'arch', 'modern', 'minimal', 'wedding'],
    aspectRatio: 0.72,
    isFrame: true,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#D8CEBC',
    viewBox: '0 0 180 250',
    renderBody: (p, s) => `
      <path d="M18 236 L18 96 A72 72 0 0 1 162 96 L162 236 Z" fill="none" stroke="${p}" stroke-width="4"/>
      <path d="M28 226 L28 98 A62 62 0 0 1 152 98 L152 226 Z" fill="none" stroke="${s}" stroke-width="2"/>
    `,
  },
  {
    id: 'frame-divider-filigree',
    label: 'Filigree Divider',
    category: 'borders',
    tags: ['frame', 'divider', 'line', 'gold', 'elegant', 'minimal'],
    aspectRatio: 4,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#57534E',
    viewBox: '0 0 400 100',
    renderBody: (p, s) => `
      <line x1="16" y1="50" x2="164" y2="50" stroke="${p}" stroke-width="2.5"/>
      <line x1="236" y1="50" x2="384" y2="50" stroke="${p}" stroke-width="2.5"/>
      <polygon points="200,32 222,50 200,68 178,50" fill="none" stroke="${p}" stroke-width="3"/>
      <circle cx="200" cy="50" r="6" fill="${s}"/>
      <circle cx="164" cy="50" r="4" fill="${p}"/><circle cx="236" cy="50" r="4" fill="${p}"/>
    `,
  },
  {
    id: 'frame-geo-corner',
    label: 'Geometric Corner',
    category: 'borders',
    tags: ['frame', 'border', 'corner', 'geometric', 'modern', 'minimal'],
    aspectRatio: 1,
    isFrame: true,
    defaultPrimary: '#2D3A4B',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <line x1="18" y1="18" x2="180" y2="18" stroke="${p}" stroke-width="4"/>
      <line x1="18" y1="18" x2="18" y2="180" stroke="${p}" stroke-width="4"/>
      <line x1="18" y1="78" x2="78" y2="18" stroke="${s}" stroke-width="3"/>
      <rect x="28" y="28" width="22" height="22" fill="${s}" opacity="0.85"/>
    `,
  },
  {
    id: 'frame-scalloped-oval',
    label: 'Scalloped Frame',
    category: 'borders',
    tags: ['frame', 'border', 'badge', 'label', 'vintage'],
    aspectRatio: 1.5,
    isFrame: true,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#FAF6EE',
    viewBox: '0 0 240 160',
    renderBody: (p, s) => `
      <rect x="14" y="14" width="212" height="132" rx="34" fill="${s}" stroke="${p}" stroke-width="4"/>
      <rect x="24" y="24" width="192" height="112" rx="26" fill="none" stroke="${p}" stroke-width="1.8" stroke-dasharray="6 4"/>
    `,
  },

  // ---- RIBBONS, BADGES & GEOMETRIC SHAPES (6) ----
  {
    id: 'shape-ribbon-banner',
    label: 'Ribbon Banner',
    category: 'shapes',
    tags: ['ribbon', 'banner', 'badge', 'label', 'classic'],
    aspectRatio: 3,
    defaultPrimary: '#9E2A32',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 300 100',
    renderBody: (p, s) => `
      <polygon points="10,24 58,24 58,82 10,82 28,53" fill="${p}" opacity="0.82"/>
      <polygon points="290,24 242,24 242,82 290,82 272,53" fill="${p}" opacity="0.82"/>
      <rect x="44" y="16" width="212" height="58" rx="4" fill="${p}" stroke="${s}" stroke-width="3"/>
      <rect x="52" y="24" width="196" height="42" rx="2" fill="none" stroke="${s}" stroke-width="1.5" stroke-opacity="0.8"/>
    `,
  },
  {
    id: 'shape-wax-seal',
    label: 'Wax Seal',
    category: 'shapes',
    tags: ['seal', 'badge', 'vintage', 'wedding', 'christmas', 'elegant'],
    aspectRatio: 1,
    defaultPrimary: '#9E2A32',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <circle cx="100" cy="100" r="82" fill="${p}" opacity="0.92"/>
      <circle cx="100" cy="100" r="64" fill="none" stroke="${s}" stroke-width="4"/>
      <circle cx="100" cy="100" r="54" fill="none" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="2"/>
      <polygon points="100,66 108,90 132,90 112,104 120,128 100,114 80,128 88,104 68,90 92,90" fill="${s}"/>
    `,
  },
  {
    id: 'shape-sunburst',
    label: 'Sunburst',
    category: 'shapes',
    tags: ['geometric', 'sun', 'minimal', 'gold', 'modern', 'badge'],
    aspectRatio: 1,
    defaultPrimary: '#C59A43',
    defaultSecondary: '#E7CFA0',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <g stroke="${s}" stroke-width="4" stroke-linecap="round">
        <line x1="100" y1="14" x2="100" y2="186"/><line x1="14" y1="100" x2="186" y2="100"/>
        <line x1="38" y1="38" x2="162" y2="162"/><line x1="162" y1="38" x2="38" y2="162"/>
      </g>
      <circle cx="100" cy="100" r="36" fill="${p}"/>
      <circle cx="100" cy="100" r="24" fill="none" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="2"/>
    `,
  },
  {
    id: 'shape-minimal-ring',
    label: 'Minimal Ring',
    category: 'shapes',
    tags: ['geometric', 'circle', 'ring', 'minimal', 'modern'],
    aspectRatio: 1,
    defaultPrimary: '#C59A43',
    defaultSecondary: '#1C1917',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <circle cx="100" cy="100" r="76" fill="none" stroke="${p}" stroke-width="4"/>
      <circle cx="108" cy="96" r="68" fill="none" stroke="${s}" stroke-width="1.5" opacity="0.55"/>
    `,
  },
  {
    id: 'shape-diamond-grid',
    label: 'Geometric Pattern',
    category: 'shapes',
    tags: ['geometric', 'pattern', 'background', 'modern', 'minimal'],
    aspectRatio: 1.6,
    defaultPrimary: '#D8CEBC',
    defaultSecondary: '#B8892D',
    viewBox: '0 0 240 150',
    renderBody: (p, s) => `
      <g fill="none" stroke="${p}" stroke-width="2" opacity="0.75">
        <polygon points="40,12 68,40 40,68 12,40"/>
        <polygon points="120,12 148,40 120,68 92,40"/>
        <polygon points="200,12 228,40 200,68 172,40"/>
        <polygon points="80,52 108,80 80,108 52,80"/>
        <polygon points="160,52 188,80 160,108 132,80"/>
        <polygon points="40,92 68,120 40,148 12,120"/>
        <polygon points="120,92 148,120 120,148 92,120"/>
        <polygon points="200,92 228,120 200,148 172,120"/>
      </g>
      <g fill="${s}" opacity="0.75">
        <circle cx="40" cy="40" r="4"/><circle cx="120" cy="40" r="4"/><circle cx="200" cy="40" r="4"/>
        <circle cx="80" cy="80" r="4"/><circle cx="160" cy="80" r="4"/>
      </g>
    `,
  },
  {
    id: 'shape-wavy-accent',
    label: 'Soft Wave',
    category: 'shapes',
    tags: ['geometric', 'wave', 'modern', 'minimal', 'background', 'divider'],
    aspectRatio: 3,
    defaultPrimary: '#E8DFD1',
    defaultSecondary: '#B8892D',
    viewBox: '0 0 300 100',
    renderBody: (p, s) => `
      <path d="M0 64 Q75 18 150 56 T300 44 L300 100 L0 100 Z" fill="${p}" opacity="0.8"/>
      <path d="M0 64 Q75 18 150 56 T300 44" fill="none" stroke="${s}" stroke-width="2.5" opacity="0.75"/>
    `,
  },
];

export const ALL_DECORATIONS: LibraryDecoration[] = [
  ...EXISTING_CHRISTMAS_WITH_TAGS,
  ...EXTRA_DECORATIONS,
];

export function findDecorationById(
  id: string | undefined
): LibraryDecoration | undefined {
  if (!id) return undefined;
  return ALL_DECORATIONS.find((d) => d.id === id);
}

export function searchDecorations(
  query: string,
  category: 'all' | 'favorites' | DecorationCategory,
  favoriteIds: Set<string>
): LibraryDecoration[] {
  const q = query.trim().toLowerCase();
  return ALL_DECORATIONS.filter((dec) => {
    if (category === 'favorites') {
      if (!favoriteIds.has(dec.id)) return false;
    } else if (category !== 'all' && dec.category !== category) {
      return false;
    }
    if (!q) return true;
    return (
      dec.label.toLowerCase().includes(q) ||
      dec.category.toLowerCase().includes(q) ||
      dec.tags.some((t) => t.includes(q))
    );
  });
}

export function renderLibraryDecorationDataUrl(
  decorationId: string,
  primaryColor?: string,
  secondaryColor?: string
): string | null {
  const def = findDecorationById(decorationId);
  if (!def) return null;
  const p =
    primaryColor && /^#[0-9A-Fa-f]{6}$/.test(primaryColor)
      ? primaryColor
      : def.defaultPrimary;
  const s =
    secondaryColor && /^#[0-9A-Fa-f]{6}$/.test(secondaryColor)
      ? secondaryColor
      : def.defaultSecondary;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.viewBox}">${def.renderBody(p, s)}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const FAVORITES_KEY = 'phifa_favorite_decorations_v1';

export function loadFavoriteDecorationIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

export function saveFavoriteDecorationIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota errors
  }
}
