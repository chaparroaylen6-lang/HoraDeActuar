// src/utils/chaosWheelEngine.js
import { supabase, isSupabaseConfigured } from './supabaseClient';

/**
 * Distribución exacta exigida:
 * - Puntos extra: 30%
 * - Monedas: 20%
 * - Bonificaciones: 15%
 * - Eventos grupales: 15%
 * - Sabotajes: 15%
 * - Protección: 5%
 */
export const WHEEL_CATEGORY_WEIGHTS = [
  { category: 'points', weight: 30, label: 'Puntos extra', color: '#6BBBF6' },
  { category: 'coins', weight: 20, label: 'Monedas', color: '#FFD166' },
  { category: 'bonus', weight: 15, label: 'Bonificación', color: '#ADF1C6' },
  { category: 'group_event', weight: 15, label: 'Evento grupal', color: '#38BDF8' },
  { category: 'sabotage', weight: 15, label: 'Sabotaje cómico', color: '#FF6B6B' },
  { category: 'protection', weight: 5, label: 'Protección', color: '#C084FC' },
];

export const CHAOS_WHEEL_OUTCOMES = [
  // 1. PUNTOS EXTRA (30%)
  {
    id: 'pts_10',
    category: 'points',
    label: '+10 Puntos',
    shortLabel: '+10 PTS',
    icon: '⭐',
    color: '#6BBBF6',
    description: 'Sumás +10 puntos directos a tu marcador de esta partida.',
    points: 10,
  },
  {
    id: 'pts_20',
    category: 'points',
    label: '+20 Puntos',
    shortLabel: '+20 PTS',
    icon: '🌟',
    color: '#3B82F6',
    description: '¡Buen tiro! Sumás +20 puntos directos.',
    points: 20,
  },
  {
    id: 'pts_35',
    category: 'points',
    label: '+35 Puntos',
    shortLabel: '+35 PTS',
    icon: '💫',
    color: '#2563EB',
    description: '¡Gran impulso! Sumás +35 puntos a tu total.',
    points: 35,
  },
  {
    id: 'pts_50',
    category: 'points',
    label: '+50 Puntos',
    shortLabel: '+50 PTS',
    icon: '🏆',
    color: '#1D4ED8',
    description: '¡Premio mayor de puntos! +50 puntos inmediatos.',
    points: 50,
  },

  // 2. MONEDAS (20%)
  {
    id: 'coins_10',
    category: 'coins',
    label: '+10 Monedas',
    shortLabel: '+10 🪙',
    icon: '🪙',
    color: '#FBBF24',
    description: 'Ganás +10 monedas para La Tiendita.',
    coins: 10,
  },
  {
    id: 'coins_20',
    category: 'coins',
    label: '+20 Monedas',
    shortLabel: '+20 🪙',
    icon: '💰',
    color: '#F59E0B',
    description: '¡Bolsa de monedas! +20 monedas directas a tu monedero.',
    coins: 20,
  },
  {
    id: 'coins_40',
    category: 'coins',
    label: '+40 Monedas',
    shortLabel: '+40 🪙',
    icon: '👑',
    color: '#D97706',
    description: '¡Cofre dorado! +40 monedas para cosméticos y mascotas.',
    coins: 40,
  },

  // 3. BONIFICACIONES (15%)
  {
    id: 'bonus_double_cap30',
    category: 'bonus',
    label: 'Doble Puntos (máx. +30)',
    shortLabel: 'x2 (Máx +30)',
    icon: '⚡',
    color: '#34D399',
    description:
      'Duplica tus puntos de la próxima ronda con un tope de +30 puntos adicionales.',
    buffType: 'double_cap30',
  },
  {
    id: 'bonus_next_15',
    category: 'bonus',
    label: '+15 Puntos Próxima Ronda',
    shortLabel: '+15 Próx.',
    icon: '🚀',
    color: '#10B981',
    description: 'Arrancás la siguiente ronda con +15 puntos asegurados al participar.',
    buffType: 'next_15',
  },
  {
    id: 'bonus_mystery_gift',
    category: 'bonus',
    label: 'Regalo Sorpresa',
    shortLabel: 'Regalo 🎁',
    icon: '🎁',
    color: '#059669',
    description: 'Caja misteriosa con +25 puntos o +25 monedas.',
    isMystery: true,
  },

  // 4. EVENTOS GRUPALES (15%)
  {
    id: 'group_star_rain',
    category: 'group_event',
    label: 'Lluvia de Estrellas',
    shortLabel: 'Todos +10 ⭐',
    icon: '🌠',
    color: '#38BDF8',
    description: '¡Evento grupal! Todos los jugadores reciben +10 puntos.',
    groupPoints: 10,
  },
  {
    id: 'group_shared_treasure',
    category: 'group_event',
    label: 'Tesoro Compartido',
    shortLabel: 'Todos +10 🪙',
    icon: '💎',
    color: '#0284C7',
    description: '¡Evento grupal! Todos los jugadores reciben +10 monedas.',
    groupCoins: 10,
  },
  {
    id: 'group_points_party',
    category: 'group_event',
    label: 'Fiesta de Puntos',
    shortLabel: 'Todos +15 🎉',
    icon: '🎊',
    color: '#0EA5E9',
    description: '¡Evento grupal! Todos los jugadores reciben +15 puntos.',
    groupPoints: 15,
  },
  {
    id: 'group_lucky_day',
    category: 'group_event',
    label: 'Día de Suerte',
    shortLabel: 'Todos +5 Próx.',
    icon: '🍀',
    color: '#22C55E',
    description:
      '¡Evento grupal! Todos reciben +5 puntos adicionales en la siguiente ronda.',
    groupNextRoundPoints: 5,
  },

  // 5. SABOTAJES CÓMICOS (15%)
  {
    id: 'sabotage_confetti_bomb',
    category: 'sabotage',
    label: 'Bombita de Confeti',
    shortLabel: 'Confeti 💥',
    icon: '🎉',
    color: '#F43F5E',
    description: 'Llena de papelitos y serpentinas la tarjeta del objetivo durante 1 ronda.',
    sabotageType: 'confetti_bomb',
  },
  {
    id: 'sabotage_ghost',
    category: 'sabotage',
    label: 'Fantasma Travieso',
    shortLabel: 'Fantasma 👻',
    icon: '👻',
    color: '#EC4899',
    description: 'Un fantasmita juguetón ronda el avatar del objetivo durante 1 ronda.',
    sabotageType: 'ghost',
  },
  {
    id: 'sabotage_banana_feet',
    category: 'sabotage',
    label: 'Pies de Banana',
    shortLabel: 'Banana 🍌',
    icon: '🍌',
    color: '#E11D48',
    description: 'El avatar del objetivo resbala cómicamente durante toda la próxima ronda.',
    sabotageType: 'banana_feet',
  },
  {
    id: 'sabotage_confusion',
    category: 'sabotage',
    label: 'Hechizo de Confusión',
    shortLabel: 'Confusión 🌀',
    icon: '🌀',
    color: '#DB2777',
    description: 'Estrellitas mareadas y marco girado para el objetivo por 1 ronda.',
    sabotageType: 'confusion',
  },
  {
    id: 'sabotage_glasses',
    category: 'sabotage',
    label: 'Gafas Ridículas',
    shortLabel: 'Gafas 🤓',
    icon: '🥸',
    color: '#BE185D',
    description: 'Le pone lentes gigantes de broma al avatar del objetivo por 1 ronda.',
    sabotageType: 'glasses',
  },
  {
    id: 'sabotage_suspicious_gift',
    category: 'sabotage',
    label: 'Regalo Sospechoso',
    shortLabel: 'Sospechoso 📦',
    icon: '📦',
    color: '#9D174D',
    description: 'Envuelve la tarjeta del objetivo en una caja misteriosa por 1 ronda.',
    sabotageType: 'suspicious_gift',
  },

  // 6. PROTECCIÓN (5%)
  {
    id: 'protection_shield',
    category: 'protection',
    label: 'Escudo Protector',
    shortLabel: 'Escudo 🛡️',
    icon: '🛡️',
    color: '#A855F7',
    description:
      'Bloquea automáticamente el próximo sabotaje dirigido hacia vos (máx. 1 escudo).',
  },
];

/**
 * 12 casillas visuales distribuidas alrededor de la ruleta para la animación.
 */
export const WHEEL_DISPLAY_SLICES = [
  { id: 's0', category: 'points', label: '+20 PTS', icon: '🌟', color: '#3B82F6', matchOutcomeIds: ['pts_10', 'pts_20'] },
  { id: 's1', category: 'coins', label: '+20 🪙', icon: '💰', color: '#F59E0B', matchOutcomeIds: ['coins_10', 'coins_20'] },
  { id: 's2', category: 'sabotage', label: 'SABOTAJE', icon: '👻', color: '#EC4899', matchOutcomeIds: ['sabotage_ghost', 'sabotage_confetti_bomb', 'sabotage_banana_feet'] },
  { id: 's3', category: 'bonus', label: 'x2 PRÓX.', icon: '⚡', color: '#10B981', matchOutcomeIds: ['bonus_double_cap30', 'bonus_next_15'] },
  { id: 's4', category: 'group_event', label: 'GRUPAL', icon: '🌠', color: '#0EA5E9', matchOutcomeIds: ['group_star_rain', 'group_points_party'] },
  { id: 's5', category: 'protection', label: 'ESCUDO', icon: '🛡️', color: '#A855F7', matchOutcomeIds: ['protection_shield'] },
  { id: 's6', category: 'points', label: '+50 PTS', icon: '🏆', color: '#2563EB', matchOutcomeIds: ['pts_35', 'pts_50'] },
  { id: 's7', category: 'coins', label: '+40 🪙', icon: '👑', color: '#D97706', matchOutcomeIds: ['coins_40'] },
  { id: 's8', category: 'sabotage', label: 'BROMA', icon: '🍌', color: '#F43F5E', matchOutcomeIds: ['sabotage_confusion', 'sabotage_glasses', 'sabotage_suspicious_gift'] },
  { id: 's9', category: 'bonus', label: 'REGALO', icon: '🎁', color: '#059669', matchOutcomeIds: ['bonus_mystery_gift'] },
  { id: 's10', category: 'group_event', label: 'TESORO', icon: '💎', color: '#0284C7', matchOutcomeIds: ['group_shared_treasure', 'group_lucky_day'] },
  { id: 's11', category: 'points', label: '+10 PTS', icon: '⭐', color: '#6BBBF6', matchOutcomeIds: ['pts_10', 'pts_20'] },
];

export function resolveSliceIndexForOutcome(outcomeId) {
  const exactIdx = WHEEL_DISPLAY_SLICES.findIndex((s) =>
    s.matchOutcomeIds.includes(outcomeId)
  );
  return exactIdx >= 0 ? exactIdx : 0;
}

/**
 * Selección ponderada exacta:
 * 30% Puntos | 20% Monedas | 15% Bonificación | 15% Grupal | 15% Sabotaje | 5% Protección
 */
export function rollWeightedChaosOutcome() {
  const roll = Math.random() * 100;
  let cumulative = 0;
  let chosenCategory = 'points';

  for (const entry of WHEEL_CATEGORY_WEIGHTS) {
    cumulative += entry.weight;
    if (roll < cumulative) {
      chosenCategory = entry.category;
      break;
    }
  }

  const candidates = CHAOS_WHEEL_OUTCOMES.filter(
    (item) => item.category === chosenCategory
  );
  const selected =
    candidates[Math.floor(Math.random() * candidates.length)] ||
    CHAOS_WHEEL_OUTCOMES[0];

  // Resolver contenido del Regalo Sorpresa al momento del giro
  const resolvedPayload = { ...selected };
  if (selected.isMystery) {
    const givePoints = Math.random() < 0.5;
    if (givePoints) {
      resolvedPayload.mysteryPoints = 25;
      resolvedPayload.mysteryCoins = 0;
      resolvedPayload.resolvedSummary = '🎁 Regalo sorpresa: +25 Puntos';
    } else {
      resolvedPayload.mysteryPoints = 0;
      resolvedPayload.mysteryCoins = 25;
      resolvedPayload.resolvedSummary = '🎁 Regalo sorpresa: +25 Monedas';
    }
  } else {
    resolvedPayload.resolvedSummary = selected.label;
  }

  return resolvedPayload;
}

/**
 * Determina los objetivos elegibles para un sabotaje respetando:
 * - No elegirse a sí mismo.
 * - No elegir al mismo objetivo dos veces consecutivas (cuando hay >1 oponente).
 */
export function getEligibleSabotageTargets({
  attackerId,
  players = [],
  lastTargetByAttacker = {},
  lastGlobalTargetId = null,
}) {
  const others = players.filter((p) => p.id !== attackerId);
  if (others.length <= 1) return others;

  const prevBySameAttacker = lastTargetByAttacker[attackerId];
  const filtered = others.filter(
    (p) => p.id !== prevBySameAttacker && p.id !== lastGlobalTargetId
  );

  if (filtered.length > 0) return filtered;

  const fallbackNotSameAttacker = others.filter(
    (p) => p.id !== prevBySameAttacker
  );
  return fallbackNotSameAttacker.length > 0 ? fallbackNotSameAttacker : others;
}

/**
 * Ejecuta y persiste en Supabase (con respaldo en memoria de sala) el giro único
 * de un jugador en una ronda. Impide giros duplicados.
 */
export async function executeAuthoritativeSpin({
  matchId,
  roundNumber,
  player,
  existingSpins = {},
  players = [],
  lastTargetByAttacker = {},
  lastGlobalTargetId = null,
  autoResolveDisconnect = false,
}) {
  // 1. Si el jugador ya tiene giro registrado en esta ronda, devolverlo sin repetir
  if (existingSpins[player.id]) {
    return existingSpins[player.id];
  }

  // 2. Consultar en Supabase si ya existe un registro previo (reconexión / anti-duplicado)
  if (isSupabaseConfigured && supabase && matchId) {
    try {
      const { data: existingRow } = await supabase
        .from('chaos_wheel_spins')
        .select('*')
        .eq('match_id', matchId)
        .eq('round_number', roundNumber)
        .eq('player_id', player.id)
        .maybeSingle();

      if (existingRow) {
        return mapDbRowToSpinRecord(existingRow);
      }
    } catch {
      // Continuar con generación autoritativa
    }
  }

  // 3. Sortear resultado ponderado
  const outcome = rollWeightedChaosOutcome();
  const sliceIndex = resolveSliceIndexForOutcome(outcome.id);
  const needsTarget = outcome.category === 'sabotage';
  const eligibleTargets = needsTarget
    ? getEligibleSabotageTargets({
        attackerId: player.id,
        players,
        lastTargetByAttacker,
        lastGlobalTargetId,
      })
    : [];

  let sabotageTargetId = null;
  let applicationStatus = 'applied';

  if (needsTarget) {
    if (eligibleTargets.length === 0) {
      applicationStatus = 'no_valid_target';
    } else if (autoResolveDisconnect) {
      // Si el jugador se desconectó o agotó su tiempo, se asigna automáticamente
      const randomTarget =
        eligibleTargets[Math.floor(Math.random() * eligibleTargets.length)];
      sabotageTargetId = randomTarget.id;
      applicationStatus = 'applied';
    } else {
      applicationStatus = 'pending_target';
    }
  } else if (autoResolveDisconnect) {
    applicationStatus = 'auto_resolved_disconnect';
  }

  const spinRecord = {
    id: `spin-${matchId}-r${roundNumber}-${player.id}`,
    matchId,
    roundNumber,
    playerId: player.id,
    playerName: player.name,
    category: outcome.category,
    outcomeId: outcome.id,
    outcomeLabel: outcome.label,
    rewardPayload: {
      ...outcome,
      sliceIndex,
    },
    sabotageTargetId,
    applicationStatus,
    createdAt: new Date().toISOString(),
  };

  // 4. Persistir en Supabase con restricción UNIQUE (match_id, round_number, player_id)
  if (isSupabaseConfigured && supabase && matchId) {
    try {
      const { data: inserted, error } = await supabase
        .from('chaos_wheel_spins')
        .insert({
          match_id: matchId,
          round_number: roundNumber,
          player_id: player.id,
          player_name: player.name,
          category: spinRecord.category,
          outcome_id: spinRecord.outcomeId,
          outcome_label: spinRecord.outcomeLabel,
          reward_payload: spinRecord.rewardPayload,
          sabotage_target_id: spinRecord.sabotageTargetId,
          application_status: spinRecord.applicationStatus,
        })
        .select('*')
        .single();

      if (!error && inserted) {
        return mapDbRowToSpinRecord(inserted);
      }

      // Si hubo conflicto UNIQUE porque ya giró, recuperar el registro original
      if (error?.code === '23505') {
        const { data: conflictRow } = await supabase
          .from('chaos_wheel_spins')
          .select('*')
          .eq('match_id', matchId)
          .eq('round_number', roundNumber)
          .eq('player_id', player.id)
          .maybeSingle();

        if (conflictRow) {
          return mapDbRowToSpinRecord(conflictRow);
        }
      }
    } catch (err) {
      console.warn('[ChaosWheel] Guardado local por indisponibilidad de tabla:', err);
    }
  }

  return spinRecord;
}

/**
 * Actualiza el objetivo elegido para un sabotaje en estado 'pending_target'.
 */
export async function persistSabotageTargetSelection({
  matchId,
  roundNumber,
  attackerId,
  targetPlayerId,
  blockedByShield = false,
}) {
  const finalStatus = blockedByShield ? 'blocked_by_shield' : 'applied';

  if (isSupabaseConfigured && supabase && matchId) {
    try {
      await supabase
        .from('chaos_wheel_spins')
        .update({
          sabotage_target_id: targetPlayerId,
          application_status: finalStatus,
        })
        .eq('match_id', matchId)
        .eq('round_number', roundNumber)
        .eq('player_id', attackerId);
    } catch {
      // Ignorar si la tabla aún no fue creada
    }
  }

  return finalStatus;
}

/**
 * Recupera todos los giros guardados de una ronda (útil al reconectarse).
 */
export async function fetchRoundWheelSpins(matchId, roundNumber) {
  if (!isSupabaseConfigured || !supabase || !matchId) return [];
  try {
    const { data, error } = await supabase
      .from('chaos_wheel_spins')
      .select('*')
      .eq('match_id', matchId)
      .eq('round_number', roundNumber)
      .order('created_at', { ascending: true });

    if (error || !Array.isArray(data)) return [];
    return data.map(mapDbRowToSpinRecord);
  } catch {
    return [];
  }
}

function mapDbRowToSpinRecord(row) {
  return {
    id: row.id,
    matchId: row.match_id,
    roundNumber: row.round_number,
    playerId: row.player_id,
    playerName: row.player_name,
    category: row.category,
    outcomeId: row.outcome_id,
    outcomeLabel: row.outcome_label,
    rewardPayload: row.reward_payload || {},
    sabotageTargetId: row.sabotage_target_id || null,
    applicationStatus: row.application_status || 'applied',
    createdAt: row.created_at,
  };
}