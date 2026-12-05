// src/utils/playerSession.js

export const DEFAULT_AVATAR = {
  // 1. Cuerpo y cara
  headShape: 'round',
  skinColor: '#E0A370',
  eyebrowStyle: 'arched',
  eyeStyle: 'normal',
  eyelashesStyle: 'natural',
  mouthStyle: 'smile',
  heightScale: 1,

  // 2. Cabello por capas, posición libre y color
  hairStyle: 'wavyLong',
  hairOffsetX: 0,
  hairOffsetY: 0,
  hairScale: 1,

  bangsStyle: 'curtain',
  bangsOffsetX: 0,
  bangsOffsetY: 0,
  bangsScale: 1,

  hairColor: '#3B2314',
  hasHighlights: false,
  dyeMode: 'gradient',
  highlightColor: '#C084FC',
  facialHair: 'none',

  // 3. Ropa
  topStyle: 'tshirt',
  topColor: '#FDE047',
  bottomStyle: 'widePants',
  bottomColor: '#6B8E78',
  shoeStyle: 'sneakers',
  shoeColor: '#FFFFFF',

  // 4. Accesorios
  hairAccessory: 'none',
  headAccessory: 'none',
  glassesStyle: 'none',
  bagAccessory: 'crossbody',
  accentColor: '#A855F7',
};

export const COLOR_PALETTES = {
  skin: ['#FDE2D2', '#F5CBA7', '#E8B48A', '#E0A370', '#C68642', '#8D5524', '#5C3818', '#3B2210'],
  hair: [
    '#1E1B18', '#3B2314', '#6F4E37', '#8B3A2B',
    '#B5651D', '#F3D078', '#9CA3AF', '#E5E7EB',
    '#1E3A8A', '#86EFAC', '#F472B6', '#A855F7',
  ],
  clothes: ['#1E293B', '#FFFFFF', '#FDE047', '#FB923C', '#F87171', '#F472B6', '#C084FC', '#60A5FA', '#6B8E78', '#A8A29E'],
  accent: ['#A855F7', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#EF4444', '#1E293B', '#FFFFFF'],
};

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const ALL_HAIR_KEYS = [
  'straightLong', 'wavyLong', 'bob', 'wolfCut', 'asymmetric', 'halfUp',
  'ponytail', 'highBun', 'doubleBuns', 'messyBun',
  'short', 'pixie', 'bald',
  'sideBraid', 'twinBraids',
  'curlyShort', 'afro',
];

const ALL_BANGS_KEYS = ['none', 'straight', 'side', 'curtain', 'wispy', 'curly'];
const ALL_HAIR_ACC_KEYS = ['none', 'none', 'bow', 'clips', 'flowers', 'stars', 'headband', 'scrunchies'];

export function generateRandomHair(currentAvatar = DEFAULT_AVATAR) {
  const hasHighlights = Math.random() > 0.55;
  return {
    ...currentAvatar,
    hairStyle: pickRandom(ALL_HAIR_KEYS),
    hairOffsetX: 0,
    hairOffsetY: 0,
    hairScale: 1,
    bangsStyle: pickRandom(ALL_BANGS_KEYS),
    bangsOffsetX: 0,
    bangsOffsetY: 0,
    bangsScale: 1,
    hairColor: pickRandom(COLOR_PALETTES.hair),
    hasHighlights,
    dyeMode: pickRandom(['front', 'streaks', 'tips', 'gradient']),
    highlightColor: pickRandom(COLOR_PALETTES.hair),
    hairAccessory: pickRandom(ALL_HAIR_ACC_KEYS),
  };
}

export function generateRandomAvatar() {
  const base = {
    headShape: pickRandom(['round', 'oval', 'square']),
    skinColor: pickRandom(COLOR_PALETTES.skin),
    eyebrowStyle: pickRandom(['straight', 'arched', 'thick', 'soft']),
    eyeStyle: pickRandom(['normal', 'happy', 'cute', 'star', 'sleepy']),
    eyelashesStyle: pickRandom(['none', 'natural', 'winged', 'doll', 'bottom']),
    mouthStyle: pickRandom(['smile', 'cat', 'neutral', 'surprised']),
    heightScale: Number((0.94 + Math.random() * 0.1).toFixed(2)),
    facialHair: Math.random() > 0.82 ? pickRandom(['mustache', 'beard', 'goatee', 'sideburns']) : 'none',
    topStyle: pickRandom(['tshirt', 'hoodie', 'cropTop', 'collared']),
    topColor: pickRandom(COLOR_PALETTES.clothes),
    bottomStyle: pickRandom(['widePants', 'shorts', 'pleatedSkirt', 'fittedJeans']),
    bottomColor: pickRandom(COLOR_PALETTES.clothes),
    shoeStyle: pickRandom(['sneakers', 'boots', 'loafers']),
    shoeColor: pickRandom(['#FFFFFF', '#1E293B', '#D97706', '#EC4899']),
    headAccessory: pickRandom(['none', 'none', 'none', 'catEars', 'beanie', 'headphones', 'crown']),
    glassesStyle: pickRandom(['none', 'none', 'round', 'square', 'sunglasses']),
    bagAccessory: pickRandom(['none', 'crossbody', 'scarf', 'backpack']),
    accentColor: pickRandom(COLOR_PALETTES.accent),
  };
  return generateRandomHair(base);
}

export function getPlayerSession() {
  let playerId = sessionStorage.getItem('vp_player_id');
  if (!playerId) {
    playerId = crypto.randomUUID();
    sessionStorage.setItem('vp_player_id', playerId);
  }

  const savedProfile = localStorage.getItem('vp_player_profile');
  const profile = savedProfile
    ? { ...JSON.parse(savedProfile), avatar: { ...DEFAULT_AVATAR, ...JSON.parse(savedProfile).avatar } }
    : { name: '', avatar: DEFAULT_AVATAR };

  return { playerId, ...profile };
}

export function savePlayerProfile(name, avatar) {
  localStorage.setItem('vp_player_profile', JSON.stringify({ name, avatar }));
}