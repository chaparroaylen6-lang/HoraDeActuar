// src/utils/economyStore.js

const ECONOMY_STORAGE_KEY = 'hda_player_economy_v1';

export const RARITIES = {
  common: {
    id: 'common',
    label: 'Común',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.18)',
    border: 'rgba(148, 163, 184, 0.45)',
  },
  uncommon: {
    id: 'uncommon',
    label: 'Poco común',
    color: '#4ADE80',
    bg: 'rgba(74, 222, 128, 0.16)',
    border: 'rgba(74, 222, 128, 0.45)',
  },
  epic: {
    id: 'epic',
    label: 'Épico',
    color: '#C084FC',
    bg: 'rgba(192, 132, 252, 0.18)',
    border: 'rgba(192, 132, 252, 0.5)',
  },
  legendary: {
    id: 'legendary',
    label: 'Legendario',
    color: '#FBBF24',
    bg: 'rgba(251, 191, 36, 0.2)',
    border: 'rgba(251, 191, 36, 0.65)',
  },
};

export const SHOP_CATEGORIES = [
  { id: 'all', label: 'Todos', icon: '✨' },
  { id: 'nameStyle', label: 'Brillos de Nombre', icon: '🏷️' },
  { id: 'pet', label: 'Mascotas', icon: '🐾' },
  { id: 'hat', label: 'Accesorios', icon: '👑' },
  { id: 'outfit', label: 'Ropa y Peinados', icon: '👗' },
  { id: 'effect', label: 'Efectos y Emotes', icon: '🎉' },
];

export const SHOP_CATALOG = [
  // --- NOMBRES CON BRILLOS ---
  {
    id: 'name-bronze',
    name: 'Brillo Bronce',
    category: 'nameStyle',
    rarity: 'common',
    price: 120,
    icon: '🥉',
    previewStyle: 'bronze',
    description: 'Tu nombre con destello metálico cálido en salas y podios.',
  },
  {
    id: 'name-silver',
    name: 'Brillo Plata',
    category: 'nameStyle',
    rarity: 'uncommon',
    price: 260,
    icon: '🥈',
    previewStyle: 'silver',
    description: 'Reflejo plateado pulido que resalta en cada ronda.',
  },
  {
    id: 'name-diamond',
    name: 'Brillo Diamante',
    category: 'nameStyle',
    rarity: 'epic',
    price: 550,
    icon: '💎',
    previewStyle: 'diamond',
    description: 'Destellos cristalinos celestes y blancos de alta pureza.',
  },
  {
    id: 'name-rainbow',
    name: 'Brillo Arcoíris',
    category: 'nameStyle',
    rarity: 'epic',
    price: 750,
    icon: '🌈',
    previewStyle: 'rainbow',
    description: 'Degradado multicolor animado en movimiento continuo.',
  },
  {
    id: 'name-galactic',
    name: 'Brillo Galáctico',
    category: 'nameStyle',
    rarity: 'legendary',
    price: 1250,
    icon: '🌌',
    previewStyle: 'galactic',
    description: 'Aura cósmica púrpura, neón y estrellas fugaces en tu apodo.',
  },

  // --- MASCOTAS ACOMPAÑANTES ANIMADAS ---
  {
    id: 'pet-kitty',
    name: 'Gatito Dormilón',
    category: 'pet',
    rarity: 'epic',
    price: 600,
    icon: '🐱',
    petType: 'kitty',
    description: 'Un michi kawaii que duerme la siesta con burbujitas Zzz junto a vos.',
  },
  {
    id: 'pet-ghost',
    name: 'Fantasmita Flotante',
    category: 'pet',
    rarity: 'epic',
    price: 700,
    icon: '👻',
    petType: 'ghost',
    description: 'Flota suavemente al lado de tu avatar y festeja tus imitaciones.',
  },
  {
    id: 'pet-bunny',
    name: 'Conejito Saltarín',
    category: 'pet',
    rarity: 'uncommon',
    price: 500,
    icon: '🐰',
    petType: 'bunny',
    description: 'Da saltitos alegres en la sala de espera y en el escenario.',
  },
  {
    id: 'pet-dragon',
    name: 'Dragón Cósmico',
    category: 'pet',
    rarity: 'legendary',
    price: 1400,
    icon: '🐲',
    petType: 'dragon',
    description: 'Compañero legendario con aura brillante que te acompaña a todas partes.',
  },

  // --- SOMBREROS Y ACCESORIOS (DIBUJADOS SOBRE LA CABEZA/OJOS DEL AVATAR) ---
  {
    id: 'hat-bow',
    name: 'Moño Rosa Coquette',
    category: 'hat',
    rarity: 'uncommon',
    price: 200,
    icon: '🎀',
    hatStyle: 'coquette_bow',
    description: 'Moño pastel con lazos suaves colocado sobre el cabello.',
  },
  {
    id: 'hat-stars',
    name: 'Gafas Estrella',
    category: 'hat',
    rarity: 'common',
    price: 150,
    icon: '⭐',
    hatStyle: 'star_glasses',
    description: 'Lentes de sol con marco dorado en forma de estrella.',
  },
  {
    id: 'hat-cat-ears',
    name: 'Orejas de Gatito',
    category: 'hat',
    rarity: 'uncommon',
    price: 280,
    icon: '😺',
    hatStyle: 'cat_ears',
    description: 'Vincha con orejitas de gato negras y centro rosado.',
  },
  {
    id: 'hat-crown',
    name: 'Corona Dorada',
    category: 'hat',
    rarity: 'epic',
    price: 450,
    icon: '👑',
    hatStyle: 'royal_crown',
    description: 'Corona real de oro con gemas para el rey o reina de la sala.',
  },

  // --- ROPA Y PEINADOS EXCLUSIVOS (VESTUARIO REAL EN EL AVATAR) ---
  {
    id: 'outfit-pajama',
    name: 'Pijama de Osito',
    category: 'outfit',
    rarity: 'uncommon',
    price: 320,
    icon: '🧸',
    outfitStyle: 'bear_pajama',
    description: 'Buzo polar marrón súper abrigado con cuello crema y orejitas de oso.',
  },
  {
    id: 'outfit-fantasy-hair',
    name: 'Peinado Fantasía Pastel',
    category: 'outfit',
    rarity: 'epic',
    price: 480,
    icon: '🦄',
    hairStyle: 'pastel_fantasy',
    description: 'Cabello degradado lila y rosa pastel con rodetes y destellos.',
  },
  {
    id: 'outfit-star-suit',
    name: 'Traje de Gala Estelar',
    category: 'outfit',
    rarity: 'legendary',
    price: 950,
    icon: '✨',
    outfitStyle: 'star_tuxedo',
    description: 'Saco azul noche de gala con solapas doradas y moño elegante.',
  },

  // --- TIENDA DE OBJETOS DIVERTIDOS (EFECTOS Y EMOTES) ---
  {
    id: 'effect-confetti',
    name: 'Confeti de Victoria',
    category: 'effect',
    rarity: 'common',
    price: 100,
    icon: '🎊',
    description: 'Lluvia de papeles de colores cada vez que ganás una ronda.',
  },
  {
    id: 'effect-emotes',
    name: 'Pack Emotes Exclusivos',
    category: 'effect',
    rarity: 'common',
    price: 150,
    icon: '🥳',
    description: 'Desbloquea reacciones extra (🥳, 🔥, 💀, 👏) en la reproducción grupal.',
  },
  {
    id: 'effect-mic',
    name: 'Micrófono Neón',
    category: 'effect',
    rarity: 'uncommon',
    price: 250,
    icon: '🎙️',
    description: 'Decora tu tarjeta de jugador con un micrófono brillante.',
  },
  {
    id: 'effect-entrance',
    name: 'Entrada Triunfal',
    category: 'effect',
    rarity: 'uncommon',
    price: 250,
    icon: '⚡',
    description: 'Destello especial al unirte a cualquier sala multijugador.',
  },
];

export const MISSIONS_CATALOG = [
  {
    id: 'mission-play-1-imitation',
    title: 'Calentando la garganta',
    description: 'Completá 1 partida en el modo Imitación.',
    target: 1,
    statKey: 'imitationMatches',
    reward: 40,
    icon: '🎤',
  },
  {
    id: 'mission-play-3-matches',
    title: 'Alma de la fiesta',
    description: 'Participá y completá 3 partidas.',
    target: 3,
    statKey: 'matchesPlayed',
    reward: 90,
    icon: '🎉',
  },
  {
    id: 'mission-play-5-rounds',
    title: 'Actor todoterreno',
    description: 'Jugá 5 rondas en total.',
    target: 5,
    statKey: 'roundsPlayed',
    reward: 60,
    icon: '🎭',
  },
  {
    id: 'mission-earn-2-awards',
    title: 'Favorito del público',
    description: 'Conseguí 2 distinciones especiales al final de una ronda.',
    target: 2,
    statKey: 'awardsEarned',
    reward: 75,
    icon: '⭐',
  },
  {
    id: 'mission-buy-1-item',
    title: 'Primer estreno',
    description: 'Comprá cualquier objeto en La Tiendita.',
    target: 1,
    statKey: 'itemsBought',
    reward: 35,
    icon: '🛍️',
  },
];

const DEFAULT_ECONOMY_STATE = {
  coins: 350, // Saldo inicial de regalo para estrenar la tienda
  inventory: [],
  equipped: {
    nameStyle: null,
    pet: null,
    hat: null,
    outfit: null,
    effect: null,
  },
  lastDailyClaimDate: '',
  claimedMissions: [],
  stats: {
    matchesPlayed: 0,
    imitationMatches: 0,
    dubbingMatches: 0,
    roundsPlayed: 0,
    awardsEarned: 0,
    itemsBought: 0,
  },
};

export function getEconomyState() {
  try {
    const raw = localStorage.getItem(ECONOMY_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        ECONOMY_STORAGE_KEY,
        JSON.stringify(DEFAULT_ECONOMY_STATE)
      );
      return { ...DEFAULT_ECONOMY_STATE };
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ECONOMY_STATE,
      ...parsed,
      equipped: {
        ...DEFAULT_ECONOMY_STATE.equipped,
        ...(parsed.equipped || {}),
      },
      stats: {
        ...DEFAULT_ECONOMY_STATE.stats,
        ...(parsed.stats || {}),
      },
    };
  } catch {
    return { ...DEFAULT_ECONOMY_STATE };
  }
}

function saveEconomyState(nextState) {
  try {
    localStorage.setItem(ECONOMY_STORAGE_KEY, JSON.stringify(nextState));
    window.dispatchEvent(new CustomEvent('hda-economy-updated', { detail: nextState }));
  } catch {
    // Ignorar errores de almacenamiento
  }
  return nextState;
}

export function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function canClaimDailyReward(state = getEconomyState()) {
  return state.lastDailyClaimDate !== getTodayKey();
}

export function claimDailyReward() {
  const state = getEconomyState();
  const today = getTodayKey();
  if (state.lastDailyClaimDate === today) {
    return { claimed: false, state };
  }
  const next = saveEconomyState({
    ...state,
    coins: state.coins + 20,
    lastDailyClaimDate: today,
  });
  return { claimed: true, reward: 20, state: next };
}

export function buyShopItem(itemId) {
  const state = getEconomyState();
  const item = SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Objeto no encontrado', state };
  if (state.inventory.includes(itemId)) {
    return { ok: false, error: 'Ya tenés este objeto', state };
  }
  if (state.coins < item.price) {
    return { ok: false, error: 'No tenés suficientes monedas', state };
  }

  const next = saveEconomyState({
    ...state,
    coins: state.coins - item.price,
    inventory: [...state.inventory, itemId],
    equipped: {
      ...state.equipped,
      [item.category]: itemId,
    },
    stats: {
      ...state.stats,
      itemsBought: (state.stats.itemsBought || 0) + 1,
    },
  });

  return { ok: true, item, state: next };
}

export function toggleEquipShopItem(itemId) {
  const state = getEconomyState();
  const item = SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item || !state.inventory.includes(itemId)) return state;

  const isCurrentlyEquipped = state.equipped[item.category] === itemId;
  return saveEconomyState({
    ...state,
    equipped: {
      ...state.equipped,
      [item.category]: isCurrentlyEquipped ? null : itemId,
    },
  });
}

export function claimMissionReward(missionId) {
  const state = getEconomyState();
  const mission = MISSIONS_CATALOG.find((m) => m.id === missionId);
  if (!mission || state.claimedMissions.includes(missionId)) {
    return { ok: false, state };
  }

  const currentVal = state.stats[mission.statKey] || 0;
  if (currentVal < mission.target) {
    return { ok: false, state };
  }

  const next = saveEconomyState({
    ...state,
    coins: state.coins + mission.reward,
    claimedMissions: [...state.claimedMissions, missionId],
  });

  return { ok: true, reward: mission.reward, state: next };
}

/**
 * Suma automáticamente las monedas ganadas al terminar una partida.
 */
export function recordMatchCompletionRewards({
  mode = 'imitation',
  roundsCompleted = 1,
  totalRounds = 1,
  awardsCount = 0,
}) {
  const state = getEconomyState();

  const baseMatchCoins = 30;
  const roundCoins = Math.max(1, roundsCompleted) * 10;
  const fullMatchBonus = roundsCompleted >= totalRounds ? 25 : 0;
  const awardsCoins = awardsCount * 15;
  const totalEarned = baseMatchCoins + roundCoins + fullMatchBonus + awardsCoins;

  const next = saveEconomyState({
    ...state,
    coins: state.coins + totalEarned,
    stats: {
      ...state.stats,
      matchesPlayed: (state.stats.matchesPlayed || 0) + 1,
      imitationMatches:
        (state.stats.imitationMatches || 0) + (mode === 'imitation' ? 1 : 0),
      dubbingMatches:
        (state.stats.dubbingMatches || 0) + (mode === 'dubbing' ? 1 : 0),
      roundsPlayed: (state.stats.roundsPlayed || 0) + Math.max(1, roundsCompleted),
      awardsEarned: (state.stats.awardsEarned || 0) + awardsCount,
    },
  });

  return {
    totalEarned,
    breakdown: {
      baseMatchCoins,
      roundCoins,
      fullMatchBonus,
      awardsCoins,
    },
    state: next,
  };
}

/**
 * Resuelve los objetos visuales equipados a partir de sus IDs (útil para mostrar
 * cosméticos de otros jugadores sincronizados en la sala).
 */
export function resolveEquippedCosmetics(equippedIds = {}) {
  const findItem = (id) => SHOP_CATALOG.find((i) => i.id === id) || null;
  return {
    nameStyle: findItem(equippedIds.nameStyle),
    pet: findItem(equippedIds.pet),
    hat: findItem(equippedIds.hat),
    outfit: findItem(equippedIds.outfit),
    effect: findItem(equippedIds.effect),
  };
}
// Agregar al final de src/utils/economyStore.js
export function addCoinsToWallet(amount) {
  const safeAmount = Math.max(0, Math.floor(Number(amount) || 0));
  if (safeAmount <= 0) return getEconomyState();
  const state = getEconomyState();
  return saveEconomyState({
    ...state,
    coins: state.coins + safeAmount,
  });
}