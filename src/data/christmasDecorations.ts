export interface DecorationDefinition {
  id: string;
  label: string;
  category: 'christmas';
  aspectRatio: number;
  defaultPrimary: string;
  defaultSecondary: string;
  viewBox: string;
  renderBody: (primary: string, secondary: string) => string;
}

export const CHRISTMAS_DECORATIONS: DecorationDefinition[] = [
  {
    id: 'xmas-tree',
    label: 'Christmas Tree',
    category: 'christmas',
    aspectRatio: 0.78,
    defaultPrimary: '#1D4A35',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 156 200',
    renderBody: (p, s) => `
      <rect x="68" y="162" width="20" height="28" rx="3" fill="#6F4E37"/>
      <path d="M78 32 L116 86 L96 86 L128 128 L104 128 L142 168 L14 168 L52 128 L28 128 L60 86 L40 86 Z" fill="${p}" opacity="0.96"/>
      <path d="M78 32 L104 86 L88 86 L112 128 L94 128 L124 168 L78 168 Z" fill="#000000" opacity="0.09"/>
      <path d="M78 8 L83 22 L98 22 L86 30 L90 44 L78 36 L66 44 L70 30 L58 22 L73 22 Z" fill="${s}"/>
      <circle cx="64" cy="96" r="5" fill="${s}"/>
      <circle cx="95" cy="112" r="5.5" fill="#B8333A"/>
      <circle cx="52" cy="142" r="6" fill="#B8333A"/>
      <circle cx="90" cy="148" r="5" fill="${s}"/>
      <circle cx="112" cy="154" r="4.5" fill="${s}"/>
      <path d="M46 118 Q78 134 108 114" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
      <path d="M32 152 Q78 166 122 146" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round" opacity="0.75"/>
    `,
  },
  {
    id: 'xmas-snowflake',
    label: 'Snowflake',
    category: 'christmas',
    aspectRatio: 1,
    defaultPrimary: '#6F8FA8',
    defaultSecondary: '#C59A43',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <g stroke="${p}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <line x1="100" y1="16" x2="100" y2="184"/>
        <line x1="27" y1="58" x2="173" y2="142"/>
        <line x1="173" y1="58" x2="27" y2="142"/>
        <path d="M84 36 L100 50 L116 36 M84 164 L100 150 L116 164"/>
        <path d="M78 58 L100 74 L122 58 M78 142 L100 126 L122 142"/>
        <path d="M38 80 L58 76 L54 56 M162 120 L142 124 L146 144"/>
        <path d="M162 80 L142 76 L146 56 M38 120 L58 124 L54 144"/>
        <polygon points="100,72 124,86 124,114 100,128 76,114 76,86" stroke-width="3.5" stroke="${s}" opacity="0.9"/>
      </g>
      <circle cx="100" cy="100" r="8" fill="${s}"/>
    `,
  },
  {
    id: 'xmas-star',
    label: 'Holiday Star',
    category: 'christmas',
    aspectRatio: 1,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#E7CFA0',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <polygon points="100,8 118,76 184,56 130,100 184,144 118,124 100,192 82,124 16,144 70,100 16,56 82,76" fill="${s}" opacity="0.5"/>
      <polygon points="100,18 115,82 180,100 115,118 100,182 85,118 20,100 85,82" fill="${p}"/>
      <polygon points="100,56 109,91 144,100 109,109 100,144 91,109 56,100 91,91" fill="${s}" opacity="0.92"/>
      <circle cx="100" cy="100" r="8" fill="#FFFFFF" opacity="0.85"/>
    `,
  },
  {
    id: 'xmas-bells',
    label: 'Classic Bells',
    category: 'christmas',
    aspectRatio: 1.05,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#A82E36',
    viewBox: '0 0 210 200',
    renderBody: (p, s) => `
      <g transform="rotate(-18 90 100)">
        <path d="M90 36 C68 36 58 64 56 106 L44 134 L136 134 L124 106 C122 64 112 36 90 36 Z" fill="${p}"/>
        <path d="M44 134 Q90 144 136 134" fill="none" stroke="#8E681E" stroke-width="5"/>
        <circle cx="90" cy="144" r="10" fill="#8E681E"/>
      </g>
      <g transform="rotate(18 122 100)">
        <path d="M122 36 C100 36 90 64 88 106 L76 134 L168 134 L156 106 C154 64 144 36 122 36 Z" fill="${p}" opacity="0.94"/>
        <path d="M76 134 Q122 144 168 134" fill="none" stroke="#8E681E" stroke-width="5"/>
        <circle cx="122" cy="144" r="10" fill="#8E681E"/>
      </g>
      <path d="M105 42 C72 10 38 36 74 52 C88 58 98 50 105 42 Z" fill="${s}"/>
      <path d="M105 42 C138 10 172 36 136 52 C122 58 112 50 105 42 Z" fill="${s}"/>
      <path d="M98 46 L74 86 M112 46 L136 86" stroke="${s}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="105" cy="44" r="11" fill="${s}" stroke="#7A1D24" stroke-width="2"/>
    `,
  },
  {
    id: 'xmas-ornament',
    label: 'Ornament',
    category: 'christmas',
    aspectRatio: 0.82,
    defaultPrimary: '#9E2A32',
    defaultSecondary: '#C8A04A',
    viewBox: '0 0 164 200',
    renderBody: (p, s) => `
      <line x1="82" y1="0" x2="82" y2="34" stroke="${s}" stroke-width="3.5"/>
      <circle cx="82" cy="36" r="8" fill="none" stroke="${s}" stroke-width="3.5"/>
      <rect x="66" y="42" width="32" height="16" rx="4" fill="${s}"/>
      <circle cx="82" cy="118" r="62" fill="${p}"/>
      <path d="M26 106 Q82 132 138 106" fill="none" stroke="${s}" stroke-width="4"/>
      <path d="M24 128 Q82 152 140 128" fill="none" stroke="${s}" stroke-width="3" opacity="0.85"/>
      <circle cx="52" cy="94" r="4" fill="${s}"/>
      <circle cx="82" cy="84" r="4.5" fill="${s}"/>
      <circle cx="112" cy="94" r="4" fill="${s}"/>
      <circle cx="62" cy="146" r="4" fill="${s}"/>
      <circle cx="102" cy="146" r="4" fill="${s}"/>
      <ellipse cx="58" cy="88" rx="12" ry="20" transform="rotate(24 58 88)" fill="#FFFFFF" opacity="0.22"/>
    `,
  },
  {
    id: 'xmas-holly',
    label: 'Holly & Berries',
    category: 'christmas',
    aspectRatio: 1.35,
    defaultPrimary: '#24523A',
    defaultSecondary: '#B82E35',
    viewBox: '0 0 270 200',
    renderBody: (p, s) => `
      <path d="M135 104 C112 72 68 48 22 68 C46 84 42 108 16 122 C60 132 104 128 135 104 Z" fill="${p}"/>
      <path d="M135 104 C158 72 202 48 248 68 C224 84 228 108 254 122 C210 132 166 128 135 104 Z" fill="${p}" opacity="0.93"/>
      <path d="M135 108 C118 130 100 162 122 188 C135 170 144 172 152 188 C168 158 158 128 135 108 Z" fill="${p}" opacity="0.86"/>
      <path d="M132 104 L42 92 M138 104 L228 92" stroke="#163524" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>
      <circle cx="122" cy="96" r="14" fill="${s}"/>
      <circle cx="148" cy="98" r="13.5" fill="${s}"/>
      <circle cx="135" cy="118" r="14" fill="${s}"/>
      <circle cx="118" cy="91" r="3.5" fill="#FFFFFF" opacity="0.45"/>
      <circle cx="144" cy="93" r="3.5" fill="#FFFFFF" opacity="0.45"/>
      <circle cx="131" cy="113" r="3.5" fill="#FFFFFF" opacity="0.45"/>
    `,
  },
  {
    id: 'xmas-pine',
    label: 'Pine Branch',
    category: 'christmas',
    aspectRatio: 1.55,
    defaultPrimary: '#1E4D36',
    defaultSecondary: '#B8892D',
    viewBox: '0 0 310 200',
    renderBody: (p, s) => `
      <path d="M22 150 Q140 88 286 58" fill="none" stroke="#5D4037" stroke-width="6" stroke-linecap="round"/>
      <g stroke="${p}" stroke-width="4.5" stroke-linecap="round">
        <line x1="62" y1="130" x2="40" y2="86"/><line x1="62" y1="130" x2="96" y2="164"/>
        <line x1="92" y1="116" x2="66" y2="66"/><line x1="92" y1="116" x2="128" y2="156"/>
        <line x1="124" y1="102" x2="98" y2="48"/><line x1="124" y1="102" x2="162" y2="144"/>
        <line x1="158" y1="88" x2="136" y2="34"/><line x1="158" y1="88" x2="196" y2="130"/>
        <line x1="194" y1="76" x2="176" y2="26"/><line x1="194" y1="76" x2="232" y2="114"/>
        <line x1="228" y1="68" x2="218" y2="24"/><line x1="228" y1="68" x2="264" y2="100"/>
        <line x1="258" y1="62" x2="256" y2="26"/><line x1="258" y1="62" x2="290" y2="86"/>
      </g>
      <circle cx="144" cy="116" r="8" fill="${s}"/>
      <circle cx="162" cy="124" r="6" fill="${s}" opacity="0.85"/>
      <circle cx="218" cy="88" r="7" fill="${s}" opacity="0.9"/>
    `,
  },
  {
    id: 'xmas-bow',
    label: 'Ribbon & Bow',
    category: 'christmas',
    aspectRatio: 1.25,
    defaultPrimary: '#9E2A32',
    defaultSecondary: '#C8A04A',
    viewBox: '0 0 250 200',
    renderBody: (p, s) => `
      <path d="M116 86 L62 184 L88 176 L102 192 L124 96 Z" fill="${p}"/>
      <path d="M134 86 L188 184 L162 176 L148 192 L126 96 Z" fill="${p}"/>
      <path d="M125 76 C70 16 14 48 26 92 C36 124 88 106 125 84 Z" fill="${p}"/>
      <path d="M125 76 C180 16 236 48 224 92 C214 124 162 106 125 84 Z" fill="${p}"/>
      <path d="M125 78 C84 44 48 64 56 84 C64 98 96 90 125 82 Z" fill="#000000" opacity="0.12"/>
      <path d="M125 78 C166 44 202 64 194 84 C186 98 154 90 125 82 Z" fill="#000000" opacity="0.12"/>
      <path d="M125 78 L66 176 M125 78 L184 176" stroke="${s}" stroke-width="2.5" opacity="0.65"/>
      <rect x="108" y="64" width="34" height="32" rx="10" fill="${p}" stroke="${s}" stroke-width="2.5"/>
    `,
  },
  {
    id: 'xmas-wreath',
    label: 'Holiday Wreath',
    category: 'christmas',
    aspectRatio: 1,
    defaultPrimary: '#1E4D36',
    defaultSecondary: '#B82E35',
    viewBox: '0 0 220 220',
    renderBody: (p, s) => `
      <circle cx="110" cy="112" r="70" fill="none" stroke="${p}" stroke-width="28" stroke-dasharray="14 6" stroke-linecap="round"/>
      <circle cx="110" cy="112" r="68" fill="none" stroke="#163A28" stroke-width="10" opacity="0.45"/>
      <g fill="${s}">
        <circle cx="110" cy="40" r="6"/><circle cx="164" cy="64" r="6"/><circle cx="180" cy="116" r="6"/>
        <circle cx="158" cy="166" r="6"/><circle cx="110" cy="184" r="6"/><circle cx="62" cy="166" r="6"/>
        <circle cx="40" cy="116" r="6"/><circle cx="56" cy="64" r="6"/>
      </g>
      <g transform="translate(55, 10) scale(0.44)">
        <path d="M116 86 L68 176 L92 168 L104 182 L124 96 Z" fill="${s}"/>
        <path d="M134 86 L182 176 L158 168 L146 182 L126 96 Z" fill="${s}"/>
        <path d="M125 76 C70 16 14 48 26 92 C36 124 88 106 125 84 Z" fill="${s}"/>
        <path d="M125 76 C180 16 236 48 224 92 C214 124 162 106 125 84 Z" fill="${s}"/>
        <rect x="108" y="64" width="34" height="32" rx="10" fill="${s}"/>
      </g>
    `,
  },
  {
    id: 'xmas-corner-flourish',
    label: 'Border Corner',
    category: 'christmas',
    aspectRatio: 1,
    defaultPrimary: '#9E7832',
    defaultSecondary: '#1E4D36',
    viewBox: '0 0 200 200',
    renderBody: (p, s) => `
      <path d="M16 180 L16 16 L180 16" fill="none" stroke="${p}" stroke-width="4" stroke-linecap="round"/>
      <path d="M28 160 L28 28 L160 28" fill="none" stroke="${p}" stroke-width="1.8" opacity="0.65"/>
      <path d="M20 46 Q46 46 46 20" fill="none" stroke="${p}" stroke-width="3"/>
      <path d="M40 40 C58 32 76 42 80 60 C60 66 44 58 40 40 Z" fill="${s}"/>
      <path d="M40 40 C32 58 42 76 60 80 C66 60 58 44 40 40 Z" fill="${s}" opacity="0.9"/>
      <circle cx="38" cy="38" r="7" fill="#B82E35"/>
      <circle cx="50" cy="32" r="5" fill="#B82E35"/>
      <circle cx="32" cy="50" r="5" fill="#B82E35"/>
    `,
  },
  {
    id: 'xmas-candy-cane',
    label: 'Candy Cane',
    category: 'christmas',
    aspectRatio: 0.72,
    defaultPrimary: '#B82E35',
    defaultSecondary: '#1E4D36',
    viewBox: '0 0 144 200',
    renderBody: (p, s) => `
      <path d="M98 178 L98 62 C98 28 46 28 46 62 L46 74" fill="none" stroke="#F8F6F2" stroke-width="24" stroke-linecap="round"/>
      <path d="M98 178 L98 62 C98 28 46 28 46 62 L46 74" fill="none" stroke="${p}" stroke-width="24" stroke-dasharray="14 14" stroke-linecap="butt"/>
      <path d="M98 178 L98 62 C98 28 46 28 46 62 L46 74" fill="none" stroke="#5A1A1E" stroke-width="24" opacity="0.06" stroke-linecap="round"/>
      <g transform="translate(52, 82) scale(0.36)">
        <path d="M125 76 C70 16 14 48 26 92 C36 124 88 106 125 84 Z" fill="${s}"/>
        <path d="M125 76 C180 16 236 48 224 92 C214 124 162 106 125 84 Z" fill="${s}"/>
        <rect x="108" y="64" width="34" height="32" rx="10" fill="${p}"/>
      </g>
    `,
  },
  {
    id: 'xmas-sparkles',
    label: 'Gold Sparkles',
    category: 'christmas',
    aspectRatio: 1.25,
    defaultPrimary: '#B8892D',
    defaultSecondary: '#E7CFA0',
    viewBox: '0 0 250 200',
    renderBody: (p, s) => `
      <polygon points="82,20 92,58 130,68 92,78 82,116 72,78 34,68 72,58" fill="${p}"/>
      <polygon points="184,56 192,84 220,92 192,100 184,128 176,100 148,92 176,84" fill="${s}"/>
      <polygon points="122,126 128,148 150,154 128,160 122,182 116,160 94,154 116,148" fill="${p}" opacity="0.88"/>
      <circle cx="48" cy="142" r="5" fill="${s}"/>
      <circle cx="164" cy="34" r="4" fill="${p}" opacity="0.8"/>
      <circle cx="218" cy="150" r="4.5" fill="${p}" opacity="0.75"/>
      <circle cx="136" cy="96" r="3" fill="${s}"/>
    `,
  },
];

export function getDecorationById(id: string | undefined): DecorationDefinition | undefined {
  if (!id) return undefined;
  return CHRISTMAS_DECORATIONS.find((d) => d.id === id);
}

export function renderDecorationDataUrl(
  decorationId: string,
  primaryColor?: string,
  secondaryColor?: string
): string | null {
  const def = getDecorationById(decorationId);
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
