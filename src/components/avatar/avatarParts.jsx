// src/components/avatar/avatarParts.jsx
import React from 'react';

export const HAIR_CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'sueltos', label: 'Sueltos' },
  { id: 'recogidos', label: 'Recogidos' },
  { id: 'cortos', label: 'Cortos' },
  { id: 'trenzas', label: 'Trenzas' },
  { id: 'rizados', label: 'Rizados' },
];

export const HEAD_SHAPES = {
  round: {
    name: 'Redondeada',
    render: (skin) => <rect x="85" y="52" width="70" height="78" rx="35" fill={skin} />,
  },
  oval: {
    name: 'Ovalada',
    render: (skin) => <rect x="88" y="48" width="64" height="84" rx="32" fill={skin} />,
  },
  square: {
    name: 'Cuadrada',
    render: (skin) => <rect x="86" y="54" width="68" height="76" rx="20" fill={skin} />,
  },
};

export const EYEBROWS = {
  straight: {
    name: 'Rectas',
    render: (color) => (
      <g stroke={color} strokeWidth="3.5" strokeLinecap="round">
        <line x1="95" y1="80" x2="111" y2="80" />
        <line x1="129" y1="80" x2="145" y2="80" />
      </g>
    ),
  },
  arched: {
    name: 'Arqueadas',
    render: (color) => (
      <g stroke={color} strokeWidth="3.5" fill="none" strokeLinecap="round">
        <path d="M95 82 Q103 75 111 81" />
        <path d="M129 81 Q137 75 145 82" />
      </g>
    ),
  },
  thick: {
    name: 'Gruesas',
    render: (color) => (
      <g stroke={color} strokeWidth="5.5" strokeLinecap="round">
        <line x1="95" y1="79" x2="111" y2="81" />
        <line x1="129" y1="81" x2="145" y2="79" />
      </g>
    ),
  },
  soft: {
    name: 'Suaves',
    render: (color) => (
      <g stroke={color} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M95 79 Q103 83 111 81" />
        <path d="M129 81 Q137 83 145 79" />
      </g>
    ),
  },
};

export const EYES = {
  normal: {
    name: 'Normales',
    render: () => (
      <g fill="#1E1B18">
        <circle cx="103" cy="93" r="4.5" />
        <circle cx="137" cy="93" r="4.5" />
        <circle cx="104.5" cy="91.5" r="1.4" fill="#FFFFFF" />
        <circle cx="138.5" cy="91.5" r="1.4" fill="#FFFFFF" />
      </g>
    ),
  },
  happy: {
    name: 'Felices',
    render: () => (
      <g stroke="#1E1B18" strokeWidth="3.5" fill="none" strokeLinecap="round">
        <path d="M96 95 Q103 86 110 95" />
        <path d="M130 95 Q137 86 144 95" />
      </g>
    ),
  },
  cute: {
    name: 'Tiernos',
    render: () => (
      <g>
        <circle cx="103" cy="93" r="6" fill="#1E1B18" />
        <circle cx="137" cy="93" r="6" fill="#1E1B18" />
        <circle cx="105" cy="91" r="2.2" fill="#FFFFFF" />
        <circle cx="139" cy="91" r="2.2" fill="#FFFFFF" />
        <ellipse cx="93" cy="102" rx="5" ry="2.8" fill="#F472B6" opacity="0.45" />
        <ellipse cx="147" cy="102" rx="5" ry="2.8" fill="#F472B6" opacity="0.45" />
      </g>
    ),
  },
  star: {
    name: 'Estrellas',
    render: () => (
      <g fill="#F59E0B" stroke="#1E1B18" strokeWidth="1.5" strokeLinejoin="round">
        <polygon points="103,85 105,90 111,90 106,94 108,99 103,96 98,99 100,94 95,90 101,90" />
        <polygon points="137,85 139,90 145,90 140,94 142,99 137,96 132,99 134,94 129,90 135,90" />
      </g>
    ),
  },
  sleepy: {
    name: 'Relajados',
    render: () => (
      <g stroke="#1E1B18" strokeWidth="3.5" fill="none" strokeLinecap="round">
        <path d="M96 92 Q103 98 110 92" />
        <path d="M130 92 Q137 98 144 92" />
      </g>
    ),
  },
};

export const EYELASHES = {
  none: {
    name: 'Sin pestañas',
    render: null,
  },
  natural: {
    name: 'Naturales',
    render: () => (
      <g stroke="#1E1B18" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M98 90 L93 87" />
        <path d="M100 88 L96 84" />
        <path d="M142 90 L147 87" />
        <path d="M140 88 L144 84" />
      </g>
    ),
  },
  winged: {
    name: 'Delineado',
    render: () => (
      <g stroke="#1E1B18" strokeLinecap="round" fill="none">
        <path d="M99 90 Q95 90 90 86" strokeWidth="2.8" />
        <path d="M97 87 L94 83" strokeWidth="2" />
        <path d="M141 90 Q145 90 150 86" strokeWidth="2.8" />
        <path d="M143 87 L146 83" strokeWidth="2" />
      </g>
    ),
  },
  doll: {
    name: 'Muñeca',
    render: () => (
      <g stroke="#1E1B18" strokeWidth="2.1" strokeLinecap="round" fill="none">
        <path d="M98 90 L93 87" />
        <path d="M101 87 L99 82" />
        <path d="M105 87 L105 82" />
        <path d="M142 90 L147 87" />
        <path d="M139 87 L141 82" />
        <path d="M135 87 L135 82" />
      </g>
    ),
  },
  bottom: {
    name: 'Inferiores',
    render: () => (
      <g stroke="#1E1B18" strokeLinecap="round" fill="none">
        <path d="M98 90 L93 87" strokeWidth="2.1" />
        <path d="M100 88 L97 84" strokeWidth="2.1" />
        <path d="M99 98 L96 101" strokeWidth="1.6" />
        <path d="M103 99 L103 102" strokeWidth="1.6" />
        <path d="M142 90 L147 87" strokeWidth="2.1" />
        <path d="M140 88 L143 84" strokeWidth="2.1" />
        <path d="M141 98 L144 101" strokeWidth="1.6" />
        <path d="M137 99 L137 102" strokeWidth="1.6" />
      </g>
    ),
  },
};

export const MOUTHS = {
  smile: {
    name: 'Sonrisa',
    render: () => (
      <path d="M111 111 Q120 120 129 111" stroke="#1E1B18" strokeWidth="3" fill="none" strokeLinecap="round" />
    ),
  },
  cat: {
    name: 'Gatito',
    render: () => (
      <path d="M110 112 Q115 117 120 112 Q125 117 130 112" stroke="#1E1B18" strokeWidth="2.8" fill="none" strokeLinecap="round" />
    ),
  },
  neutral: {
    name: 'Neutra',
    render: () => (
      <line x1="112" y1="113" x2="128" y2="113" stroke="#1E1B18" strokeWidth="3" strokeLinecap="round" />
    ),
  },
  surprised: {
    name: 'Sorpresa',
    render: () => (
      <circle cx="120" cy="113" r="4.5" fill="#7F1D1D" stroke="#1E1B18" strokeWidth="2.2" />
    ),
  },
};

export const FACIAL_HAIR = {
  none: { name: 'Sin vello', render: null },
  mustache: {
    name: 'Bigote',
    render: (color) => (
      <path d="M107 107 Q114 103 120 107 Q126 103 133 107" stroke={color} strokeWidth="4.5" fill="none" strokeLinecap="round" />
    ),
  },
  goatee: {
    name: 'Candado',
    render: (color) => (
      <g fill={color}>
        <path d="M108 107 Q120 103 132 107" stroke={color} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M113 119 Q120 128 127 119 Z" />
      </g>
    ),
  },
  beard: {
    name: 'Barba',
    render: (color) => (
      <path
        d="M86 96 C86 126, 102 134, 120 134 C138 134, 154 126, 154 96 C150 112, 138 118, 120 118 C102 118, 90 112, 86 96 Z"
        fill={color}
      />
    ),
  },
  sideburns: {
    name: 'Patillas',
    render: (color) => (
      <g fill={color}>
        <path d="M84 82 L91 82 L91 108 Q85 108 84 100 Z" />
        <path d="M149 82 L156 82 L156 100 Q155 108 149 108 Z" />
      </g>
    ),
  },
};

// ============================================================================
// 17 ESTILOS DE CABELLO
// ============================================================================
export const HAIR_STYLES = {
  straightLong: {
    name: 'Largo Lacio',
    category: 'sueltos',
    back: ({ fill, streakColor }) => (
      <g>
        <path d="M77 72 C75 110, 75 165, 77 206 L163 206 C165 165, 165 110, 163 72 Z" fill={fill} />
        {streakColor && (
          <g stroke={streakColor} strokeWidth="4.5" strokeLinecap="round" opacity="0.85">
            <line x1="86" y1="95" x2="85" y2="202" />
            <line x1="154" y1="95" x2="155" y2="202" />
          </g>
        )}
      </g>
    ),
    front: ({ fill }) => (
      <path d="M81 82 C81 42, 159 42, 159 82 C152 62, 132 54, 120 54 C108 54, 88 62, 81 82 Z" fill={fill} />
    ),
  },
  wavyLong: {
    name: 'Ondulado',
    category: 'sueltos',
    back: ({ fill, streakColor }) => (
      <g>
        <path d="M76 75 C64 115, 68 155, 78 185 C95 192, 145 192, 162 185 C172 155, 176 115, 164 75 Z" fill={fill} />
        {streakColor && (
          <g stroke={streakColor} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.85">
            <path d="M80 105 C73 135, 76 160, 83 182" />
            <path d="M160 105 C167 135, 164 160, 157 182" />
          </g>
        )}
      </g>
    ),
    front: ({ fill }) => (
      <path d="M82 82 C80 42, 160 42, 158 82 C148 62, 132 56, 120 56 C108 56, 92 62, 82 82 Z" fill={fill} />
    ),
  },
  bob: {
    name: 'Bob / Melena',
    category: 'sueltos',
    back: ({ fill, streakColor }) => (
      <g>
        <path d="M76 74 C70 106, 74 134, 84 146 L156 146 C166 134, 170 106, 164 74 Z" fill={fill} />
        {streakColor && (
          <path d="M83 96 Q80 122 87 142" stroke={streakColor} strokeWidth="5" strokeLinecap="round" fill="none" />
        )}
      </g>
    ),
    front: ({ fill }) => (
      <path d="M80 84 C80 42, 160 42, 160 84 C150 62, 130 55, 120 55 C110 55, 90 62, 80 84 Z" fill={fill} />
    ),
  },
  wolfCut: {
    name: 'Wolf Cut',
    category: 'sueltos',
    back: ({ fill, streakColor }) => (
      <g>
        <path
          d="M78 72 L68 108 L78 114 L67 146 L84 152 L78 172 L102 166 L138 166 L162 172 L156 152 L173 146 L162 114 L172 108 L162 72 Z"
          fill={fill}
        />
        {streakColor && (
          <g stroke={streakColor} strokeWidth="4" strokeLinecap="round">
            <line x1="76" y1="125" x2="71" y2="144" />
            <line x1="164" y1="125" x2="169" y2="144" />
          </g>
        )}
      </g>
    ),
    front: ({ fill }) => (
      <path d="M81 84 L76 62 L92 50 L108 42 L120 46 L132 42 L148 50 L164 62 L159 84 C146 62, 94 62, 81 84 Z" fill={fill} />
    ),
  },
  asymmetric: {
    name: 'Asimétrico',
    category: 'sueltos',
    back: ({ fill, streakColor }) => (
      <g>
        <path d="M76 74 C70 112, 74 146, 82 164 L118 144 L158 114 C164 98, 164 84, 160 74 Z" fill={fill} />
        {streakColor && (
          <path d="M82 95 C78 122, 80 144, 85 160" stroke={streakColor} strokeWidth="5" strokeLinecap="round" fill="none" />
        )}
      </g>
    ),
    front: ({ fill }) => (
      <path d="M80 86 C80 42, 158 42, 158 80 C142 58, 102 58, 80 86 Z" fill={fill} />
    ),
  },
  halfUp: {
    name: 'Semirrecogido',
    category: 'recogidos',
    back: ({ fill, accent, streakColor }) => (
      <g>
        <circle cx="120" cy="40" r="16" fill={fill} />
        <rect x="108" y="48" width="24" height="6" rx="3" fill={accent} />
        <path d="M77 78 C70 118, 74 162, 82 192 L158 192 C166 162, 170 118, 163 78 Z" fill={fill} />
        {streakColor && (
          <path d="M85 110 L84 186" stroke={streakColor} strokeWidth="5" strokeLinecap="round" />
        )}
      </g>
    ),
    front: ({ fill }) => (
      <path d="M82 82 C82 44, 158 44, 158 82 C144 60, 96 60, 82 82 Z" fill={fill} />
    ),
  },
  ponytail: {
    name: 'Cola de Caballo',
    category: 'recogidos',
    back: ({ fill, accent, streakColor }) => (
      <g>
        <path d="M134 52 C172 44, 184 98, 166 146 C154 126, 150 92, 134 68 Z" fill={fill} />
        {streakColor && (
          <path d="M156 68 C170 92, 172 118, 165 140" stroke={streakColor} strokeWidth="5" strokeLinecap="round" fill="none" />
        )}
        <circle cx="140" cy="58" r="7" fill={accent} />
      </g>
    ),
    front: ({ fill }) => (
      <path d="M83 84 C83 42, 157 42, 157 84 C142 60, 98 60, 83 84 Z" fill={fill} />
    ),
  },
  highBun: {
    name: 'Moño Alto',
    category: 'recogidos',
    back: ({ fill, accent, streakColor }) => (
      <g>
        <circle cx="120" cy="36" r="21" fill={fill} />
        {streakColor && (
          <path d="M108 32 Q120 22 132 32" stroke={streakColor} strokeWidth="4.5" strokeLinecap="round" fill="none" />
        )}
        <rect x="105" y="48" width="30" height="7" rx="3.5" fill={accent} />
      </g>
    ),
    front: ({ fill }) => (
      <path d="M83 84 C83 44, 157 44, 157 84 C142 60, 98 60, 83 84 Z" fill={fill} />
    ),
  },
  doubleBuns: {
    name: 'Dos Moños',
    category: 'recogidos',
    back: ({ fill, accent, streakColor }) => (
      <g>
        <circle cx="84" cy="48" r="17" fill={fill} />
        <circle cx="156" cy="48" r="17" fill={fill} />
        {streakColor && (
          <g stroke={streakColor} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M76 44 Q84 36 92 44" />
            <path d="M148 44 Q156 36 164 44" />
          </g>
        )}
        <circle cx="92" cy="57" r="5.5" fill={accent} />
        <circle cx="148" cy="57" r="5.5" fill={accent} />
      </g>
    ),
    front: ({ fill }) => (
      <path d="M83 84 C83 44, 157 44, 157 84 C142 60, 98 60, 83 84 Z" fill={fill} />
    ),
  },
  messyBun: {
    name: 'Rodete Despeinado',
    category: 'recogidos',
    back: ({ fill, streakColor }) => (
      <g>
        <path d="M100 44 C96 24, 124 18, 134 28 C148 24, 154 44, 140 54 L102 54 Z" fill={fill} />
        <path d="M138 30 L148 22 M102 32 L93 25" stroke={fill} strokeWidth="3.5" strokeLinecap="round" />
        {streakColor && (
          <path d="M110 34 Q122 26 134 36" stroke={streakColor} strokeWidth="4" strokeLinecap="round" fill="none" />
        )}
      </g>
    ),
    front: ({ fill }) => (
      <path d="M83 84 C83 44, 157 44, 157 84 C142 60, 98 60, 83 84 Z" fill={fill} />
    ),
  },
  short: {
    name: 'Corto',
    category: 'cortos',
    back: null,
    front: ({ fill, streakColor }) => (
      <g>
        <path d="M83 84 C82 40, 158 40, 157 84 C142 58, 98 58, 83 84 Z" fill={fill} />
        {streakColor && (
          <path d="M108 48 L118 62 L126 49" stroke={streakColor} strokeWidth="4.5" strokeLinecap="round" fill="none" />
        )}
      </g>
    ),
  },
  pixie: {
    name: 'Pixie',
    category: 'cortos',
    back: null,
    front: ({ fill, streakColor }) => (
      <g>
        <path d="M82 90 L80 62 L96 44 L120 40 L144 44 L160 62 L158 90 L151 74 C138 56, 102 56, 89 74 Z" fill={fill} />
        {streakColor && (
          <path d="M98 50 L112 60" stroke={streakColor} strokeWidth="4.5" strokeLinecap="round" />
        )}
      </g>
    ),
  },
  bald: {
    name: 'Rapado',
    category: 'cortos',
    back: null,
    front: null,
  },
  sideBraid: {
    name: 'Trenza Lateral',
    category: 'trenzas',
    back: ({ fill, accent, streakColor }) => (
      <g>
        <g fill={fill}>
          <ellipse cx="154" cy="96" rx="10" ry="12" />
          <ellipse cx="157" cy="114" rx="10" ry="12" />
          <ellipse cx="159" cy="132" rx="10" ry="12" />
          <ellipse cx="160" cy="150" rx="9.5" ry="12" />
          <ellipse cx="160" cy="168" rx="9" ry="11" />
          <path d="M154 182 L166 182 L160 202 Z" />
        </g>
        {streakColor && (
          <g fill={streakColor}>
            <ellipse cx="157" cy="114" rx="5" ry="7" />
            <ellipse cx="160" cy="150" rx="5" ry="7" />
          </g>
        )}
        <rect x="152" y="177" width="16" height="6" rx="3" fill={accent} />
      </g>
    ),
    front: ({ fill }) => (
      <path d="M82 84 C82 42, 158 42, 158 84 C144 60, 96 60, 82 84 Z" fill={fill} />
    ),
  },
  twinBraids: {
    name: 'Dos Trenzas',
    category: 'trenzas',
    back: ({ fill, accent, streakColor }) => (
      <g>
        <g fill={fill}>
          <ellipse cx="82" cy="98" rx="9" ry="11" />
          <ellipse cx="79" cy="116" rx="9" ry="11" />
          <ellipse cx="77" cy="134" rx="9" ry="11" />
          <ellipse cx="76" cy="152" rx="8.5" ry="11" />
          <path d="M70 166 L82 166 L76 184 Z" />
        </g>
        <g fill={fill}>
          <ellipse cx="158" cy="98" rx="9" ry="11" />
          <ellipse cx="161" cy="116" rx="9" ry="11" />
          <ellipse cx="163" cy="134" rx="9" ry="11" />
          <ellipse cx="164" cy="152" rx="8.5" ry="11" />
          <path d="M158 166 L170 166 L164 184 Z" />
        </g>
        {streakColor && (
          <g fill={streakColor}>
            <ellipse cx="79" cy="116" rx="4.5" ry="6" />
            <ellipse cx="161" cy="116" rx="4.5" ry="6" />
          </g>
        )}
        <rect x="69" y="161" width="14" height="5.5" rx="2.5" fill={accent} />
        <rect x="157" y="161" width="14" height="5.5" rx="2.5" fill={accent} />
      </g>
    ),
    front: ({ fill }) => (
      <path d="M82 84 C82 42, 158 42, 158 84 C144 60, 96 60, 82 84 Z" fill={fill} />
    ),
  },
  curlyShort: {
    name: 'Rizado',
    category: 'rizados',
    back: ({ fill }) => (
      <g fill={fill}>
        <circle cx="80" cy="74" r="16" />
        <circle cx="160" cy="74" r="16" />
        <circle cx="78" cy="94" r="14" />
        <circle cx="162" cy="94" r="14" />
      </g>
    ),
    front: ({ fill, streakColor }) => (
      <g fill={fill}>
        <circle cx="92" cy="56" r="16" />
        <circle cx="120" cy="50" r="19" />
        <circle cx="148" cy="56" r="16" />
        <circle cx="105" cy="64" r="13" />
        <circle cx="135" cy="64" r="13" />
        {streakColor && <circle cx="136" cy="52" r="8" fill={streakColor} />}
      </g>
    ),
  },
  afro: {
    name: 'Afro',
    category: 'rizados',
    back: ({ fill, streakColor }) => (
      <g fill={fill}>
        <circle cx="120" cy="78" r="56" />
        <circle cx="72" cy="84" r="22" />
        <circle cx="168" cy="84" r="22" />
        <circle cx="84" cy="44" r="22" />
        <circle cx="156" cy="44" r="22" />
        <circle cx="120" cy="34" r="24" />
        {streakColor && (
          <>
            <circle cx="152" cy="46" r="12" fill={streakColor} opacity="0.85" />
            <circle cx="166" cy="76" r="10" fill={streakColor} opacity="0.85" />
          </>
        )}
      </g>
    ),
    front: ({ fill }) => (
      <path d="M83 84 C84 44, 156 44, 157 84 C144 62, 96 62, 83 84 Z" fill={fill} />
    ),
  },
};

// ============================================================================
// 6 ESTILOS DE FLEQUILLO INDEPENDIENTES
// ============================================================================
export const BANGS_STYLES = {
  none: {
    name: 'Despejado',
    render: ({ frontHighlight }) =>
      frontHighlight ? (
        <g stroke={frontHighlight} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M90 66 Q84 88 86 112" />
          <path d="M150 66 Q156 88 154 112" />
        </g>
      ) : null,
  },
  straight: {
    name: 'Recto',
    render: ({ fill, frontHighlight }) => (
      <g>
        <path d="M83 80 C84 52, 156 52, 157 80 L146 76 L136 80 L124 75 L112 80 L98 75 Z" fill={fill} />
        {frontHighlight && (
          <g fill={frontHighlight}>
            <rect x="87" y="62" width="7" height="17" rx="3" />
            <rect x="146" y="62" width="7" height="17" rx="3" />
          </g>
        )}
      </g>
    ),
  },
  side: {
    name: 'De Lado',
    render: ({ fill, frontHighlight }) => (
      <g>
        <path d="M83 82 C85 50, 155 50, 157 76 C135 76, 108 68, 83 82 Z" fill={fill} />
        {frontHighlight && (
          <path d="M92 75 Q116 68 142 66" stroke={frontHighlight} strokeWidth="5" strokeLinecap="round" fill="none" />
        )}
      </g>
    ),
  },
  curtain: {
    name: 'Cortina',
    render: ({ fill, frontHighlight }) => (
      <g>
        <path d="M82 92 C82 54, 118 52, 120 64 C112 72, 96 82, 82 92 Z" fill={fill} />
        <path d="M158 92 C158 54, 122 52, 120 64 C128 72, 144 82, 158 92 Z" fill={fill} />
        {frontHighlight && (
          <g stroke={frontHighlight} strokeWidth="4.5" strokeLinecap="round" fill="none">
            <path d="M115 64 Q98 76 86 90" />
            <path d="M125 64 Q142 76 154 90" />
          </g>
        )}
      </g>
    ),
  },
  wispy: {
    name: 'Mechones',
    render: ({ fill, frontHighlight }) => (
      <g fill={fill}>
        <path d="M84 86 Q88 64 95 58 Q96 74 91 88 Z" />
        <path d="M104 80 Q110 60 116 56 Q115 70 110 81 Z" />
        <path d="M136 80 Q130 60 124 56 Q125 70 130 81 Z" />
        <path d="M156 86 Q152 64 145 58 Q144 74 149 88 Z" />
        {frontHighlight && (
          <>
            <path d="M85 85 Q89 65 94 60 Q95 73 90 86 Z" fill={frontHighlight} />
            <path d="M155 85 Q151 65 146 60 Q145 73 150 86 Z" fill={frontHighlight} />
          </>
        )}
      </g>
    ),
  },
  curly: {
    name: 'Rizado',
    render: ({ fill, frontHighlight }) => (
      <g fill={fill}>
        <circle cx="94" cy="68" r="9" />
        <circle cx="108" cy="66" r="10" />
        <circle cx="122" cy="65" r="10" />
        <circle cx="136" cy="66" r="10" />
        <circle cx="148" cy="69" r="8.5" />
        {frontHighlight && <circle cx="136" cy="66" r="6" fill={frontHighlight} />}
      </g>
    ),
  },
};

// ============================================================================
// 7 ACCESORIOS EXCLUSIVOS PARA EL CABELLO
// ============================================================================
export const HAIR_ACCESSORIES = {
  none: { name: 'Ninguno', render: null },
  bow: {
    name: 'Moño',
    render: (accent) => (
      <g fill={accent} stroke="#1E1B18" strokeWidth="1.8" strokeLinejoin="round">
        <polygon points="120,46 100,34 103,56" />
        <polygon points="120,46 140,34 137,56" />
        <circle cx="120" cy="46" r="5" />
      </g>
    ),
  },
  clips: {
    name: 'Hebillas',
    render: (accent) => (
      <g>
        <rect x="136" y="64" width="15" height="5" rx="2.5" transform="rotate(14 136 64)" fill={accent} stroke="#1E1B18" strokeWidth="1.4" />
        <rect x="134" y="72" width="15" height="5" rx="2.5" transform="rotate(14 134 72)" fill="#FDE047" stroke="#1E1B18" strokeWidth="1.4" />
      </g>
    ),
  },
  flowers: {
    name: 'Flores',
    render: (accent) => (
      <g>
        <g transform="translate(92, 62)">
          <circle cx="0" cy="-5" r="4.5" fill={accent} />
          <circle cx="5" cy="0" r="4.5" fill={accent} />
          <circle cx="0" cy="5" r="4.5" fill={accent} />
          <circle cx="-5" cy="0" r="4.5" fill={accent} />
          <circle cx="0" cy="0" r="3" fill="#FDE047" />
        </g>
        <g transform="translate(148, 62)">
          <circle cx="0" cy="-5" r="4.5" fill={accent} />
          <circle cx="5" cy="0" r="4.5" fill={accent} />
          <circle cx="0" cy="5" r="4.5" fill={accent} />
          <circle cx="-5" cy="0" r="4.5" fill={accent} />
          <circle cx="0" cy="0" r="3" fill="#FDE047" />
        </g>
      </g>
    ),
  },
  stars: {
    name: 'Estrellitas',
    render: (accent) => (
      <g fill={accent} stroke="#1E1B18" strokeWidth="1.4" strokeLinejoin="round">
        <polygon points="94,56 96,61 101,61 97,64 98,69 94,66 90,69 91,64 87,61 92,61" />
        <polygon points="146,56 148,61 153,61 149,64 150,69 146,66 142,69 143,64 139,61 144,61" />
      </g>
    ),
  },
  headband: {
    name: 'Vincha',
    render: (accent) => (
      <path
        d="M82 78 C84 42, 156 42, 158 78"
        fill="none"
        stroke={accent}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
    ),
  },
  scrunchies: {
    name: 'Colitas',
    render: (accent) => (
      <g fill={accent} stroke="#1E1B18" strokeWidth="1.6">
        <circle cx="85" cy="64" r="7.5" />
        <circle cx="85" cy="64" r="3" fill="#FFFFFF" />
        <circle cx="155" cy="64" r="7.5" />
        <circle cx="155" cy="64" r="3" fill="#FFFFFF" />
      </g>
    ),
  },
};

// ============================================================================
// ROPA SUPERIOR (MANGAS ALINEADAS CON BRAZOS Y CUELLO SUAVIZADO)
// Brazos base en AvatarRenderer:
//   Izquierdo: M92 154 L72 142 L62 118
//   Derecho:   M148 154 L161 185 L158 212
// ============================================================================
export const TOPS = {
  tshirt: {
    name: 'Camiseta',
    render: (color) => (
      <g>
        {/* Mangas cortas alineadas con los brazos */}
        <path d="M96 147 L81 138 L73 152 L88 161 Z" fill={color} />
        <path d="M155 150 L163 169 L148 175 L141 157 Z" fill={color} />
        {/* Torso con hombros redondeados y cuello abierto */}
        <path
          d="M110 142 Q120 153 130 142 Q144 143 150 153 L151 221 L89 221 L90 153 Q96 143 110 142 Z"
          fill={color}
        />
      </g>
    ),
  },
  hoodie: {
    name: 'Sudadera',
    render: (color) => (
      <g>
        {/* Manga larga izquierda (acompaña el codo levantado) */}
        <path d="M96 147 L76 135 L71 121 L56 127 L65 148 L88 161 Z" fill={color} />
        {/* Manga larga derecha (acompaña el codo relajado) */}
        <path d="M156 150 L169 184 L166 206 L150 205 L153 186 L140 157 Z" fill={color} />
        {/* Torso recto con hombros suaves */}
        <path
          d="M109 142 Q120 154 131 142 Q144 143 150 153 L152 222 L88 222 L90 153 Q96 143 109 142 Z"
          fill={color}
        />
        {/* Borde suave de capucha */}
        <path
          d="M106 143 Q120 159 134 143"
          fill="none"
          stroke="rgba(0,0,0,0.22)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Cordones */}
        <line x1="114" y1="155" x2="114" y2="174" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="126" y1="155" x2="126" y2="174" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        {/* Bolsillo canguro */}
        <path d="M102 197 L138 197 L141 217 L99 217 Z" fill="rgba(0,0,0,0.1)" />
      </g>
    ),
  },
  cropTop: {
    name: 'Top Corto',
    render: (color) => (
      <g>
        {/* Mangas cortas alineadas */}
        <path d="M96 147 L82 139 L74 152 L88 161 Z" fill={color} />
        <path d="M155 150 L162 167 L148 173 L141 157 Z" fill={color} />
        {/* Top corto (deja ver la piel real del torso debajo) */}
        <path
          d="M110 142 Q120 152 130 142 Q144 143 150 153 L149 193 L91 193 L90 153 Q96 143 110 142 Z"
          fill={color}
        />
      </g>
    ),
  },
  collared: {
    name: 'Camisa',
    render: (color) => (
      <g>
        {/* Mangas cortas alineadas */}
        <path d="M96 147 L81 138 L73 152 L88 161 Z" fill={color} />
        <path d="M155 150 L163 169 L148 175 L141 157 Z" fill={color} />
        {/* Cuerpo camisa */}
        <path
          d="M110 142 L130 142 Q144 143 150 153 L151 221 L89 221 L90 153 Q96 143 110 142 Z"
          fill={color}
        />
        {/* Solapas del cuello */}
        <polygon points="108,142 120,156 112,163" fill="#FFFFFF" />
        <polygon points="132,142 120,156 128,163" fill="#FFFFFF" />
        <circle cx="120" cy="171" r="2" fill="rgba(0,0,0,0.3)" />
        <circle cx="120" cy="188" r="2" fill="rgba(0,0,0,0.3)" />
        <circle cx="120" cy="205" r="2" fill="rgba(0,0,0,0.3)" />
      </g>
    ),
  },
};

export const BOTTOMS = {
  widePants: {
    name: 'Pantalón Ancho',
    render: (color) => (
      <g fill={color}>
        <path d="M89 218 L151 218 L156 322 L126 322 L120 255 L114 322 L84 322 Z" />
        <line x1="120" y1="220" x2="120" y2="255" stroke="rgba(0,0,0,0.18)" strokeWidth="2" />
      </g>
    ),
  },
  fittedJeans: {
    name: 'Jeans',
    render: (color) => (
      <g fill={color}>
        <path d="M90 218 L150 218 L145 322 L125 322 L120 252 L115 322 L95 322 Z" />
      </g>
    ),
  },
  shorts: {
    name: 'Shorts',
    render: (color) => (
      <g fill={color}>
        <path d="M89 218 L151 218 L154 266 L124 266 L120 248 L116 266 L86 266 Z" />
      </g>
    ),
  },
  pleatedSkirt: {
    name: 'Falda',
    render: (color) => (
      <g>
        <path d="M90 218 L150 218 L162 274 L78 274 Z" fill={color} />
        <line x1="104" y1="222" x2="98" y2="274" stroke="rgba(0,0,0,0.15)" strokeWidth="2" />
        <line x1="120" y1="222" x2="120" y2="274" stroke="rgba(0,0,0,0.15)" strokeWidth="2" />
        <line x1="136" y1="222" x2="142" y2="274" stroke="rgba(0,0,0,0.15)" strokeWidth="2" />
      </g>
    ),
  },
};

export const SHOES = {
  sneakers: {
    name: 'Zapatillas',
    render: (color) => (
      <g>
        <rect x="85" y="320" width="28" height="14" rx="7" fill={color} stroke="#1E293B" strokeWidth="2" />
        <rect x="127" y="320" width="28" height="14" rx="7" fill={color} stroke="#1E293B" strokeWidth="2" />
        <line x1="86" y1="330" x2="112" y2="330" stroke="#94A3B8" strokeWidth="2.5" />
        <line x1="128" y1="330" x2="154" y2="330" stroke="#94A3B8" strokeWidth="2.5" />
      </g>
    ),
  },
  boots: {
    name: 'Botas',
    render: (color) => (
      <g fill={color} stroke="#1E293B" strokeWidth="2">
        <path d="M93 302 L113 302 L113 334 L85 334 L85 324 L93 320 Z" />
        <path d="M127 302 L147 302 L147 320 L155 324 L155 334 L127 334 Z" />
      </g>
    ),
  },
  loafers: {
    name: 'Zapatos',
    render: (color) => (
      <g fill={color} stroke="#1E293B" strokeWidth="2">
        <rect x="87" y="322" width="26" height="12" rx="6" />
        <rect x="127" y="322" width="26" height="12" rx="6" />
      </g>
    ),
  },
};

export const HEAD_ACCESSORIES = {
  none: { name: 'Ninguno', render: null },
  catEars: {
    name: 'Orejas Gato',
    render: (hairColor, accentColor) => (
      <g>
        <polygon points="88,62 80,28 108,48" fill={hairColor} stroke="#1E1B18" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="91,57 86,36 103,49" fill={accentColor} />
        <polygon points="152,62 160,28 132,48" fill={hairColor} stroke="#1E1B18" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="149,57 154,36 137,49" fill={accentColor} />
      </g>
    ),
  },
  beanie: {
    name: 'Gorro',
    render: (_, accentColor) => (
      <g>
        <path d="M82 66 C82 32, 158 32, 158 66 Z" fill={accentColor} />
        <rect x="79" y="58" width="82" height="14" rx="7" fill={accentColor} stroke="rgba(0,0,0,0.18)" strokeWidth="2" />
      </g>
    ),
  },
  headphones: {
    name: 'Audífonos',
    render: (_, accentColor) => (
      <g>
        <path d="M78 92 C78 36, 162 36, 162 92" fill="none" stroke={accentColor} strokeWidth="7" strokeLinecap="round" />
        <rect x="70" y="78" width="14" height="30" rx="7" fill={accentColor} stroke="#1E1B18" strokeWidth="2" />
        <rect x="156" y="78" width="14" height="30" rx="7" fill={accentColor} stroke="#1E1B18" strokeWidth="2" />
      </g>
    ),
  },
  crown: {
    name: 'Corona',
    render: () => (
      <g fill="#FBBF24" stroke="#B45309" strokeWidth="2" strokeLinejoin="round">
        <polygon points="98,48 94,28 109,38 120,24 131,38 146,28 142,48" />
      </g>
    ),
  },
};

export const GLASSES = {
  none: { name: 'Sin lentes', render: null },
  round: {
    name: 'Redondos',
    render: (accent) => (
      <g stroke={accent} strokeWidth="2.8" fill="rgba(255,255,255,0.2)">
        <circle cx="103" cy="93" r="11" />
        <circle cx="137" cy="93" r="11" />
        <line x1="114" y1="93" x2="126" y2="93" />
      </g>
    ),
  },
  square: {
    name: 'Cuadrados',
    render: (accent) => (
      <g stroke={accent} strokeWidth="2.8" fill="rgba(255,255,255,0.2)">
        <rect x="91" y="84" width="23" height="17" rx="4" />
        <rect x="126" y="84" width="23" height="17" rx="4" />
        <line x1="114" y1="92" x2="126" y2="92" />
      </g>
    ),
  },
  sunglasses: {
    name: 'De Sol',
    render: () => (
      <g fill="#1E293B" stroke="#0F172A" strokeWidth="2">
        <path d="M89 85 L116 85 L113 101 Q102 104 91 100 Z" />
        <path d="M124 85 L151 85 L149 100 Q138 104 127 101 Z" />
        <line x1="116" y1="88" x2="124" y2="88" strokeWidth="3" />
      </g>
    ),
  },
};

export const BAG_ACCESSORIES = {
  none: { name: 'Ninguno', render: null },
  crossbody: {
    name: 'Bolso Cruzado',
    render: (accentColor) => (
      <g>
        <line x1="143" y1="148" x2="90" y2="218" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
        <rect x="76" y="212" width="24" height="22" rx="8" fill={accentColor} stroke="rgba(0,0,0,0.2)" strokeWidth="2" />
        <path d="M76 218 Q88 224 100 218" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
      </g>
    ),
  },
  scarf: {
    name: 'Bufanda',
    render: (accentColor) => (
      <g fill={accentColor}>
        <rect x="98" y="138" width="44" height="13" rx="6.5" />
        <path d="M126 148 L138 148 L142 184 L128 184 Z" />
      </g>
    ),
  },
  backpack: {
    name: 'Mochila',
    render: (accentColor) => (
      <g stroke={accentColor} strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M98 148 Q92 178 96 204" />
        <path d="M142 148 Q148 178 144 204" />
      </g>
    ),
  },
};
