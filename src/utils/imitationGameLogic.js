// src/utils/imitationGameLogic.js
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { buildDefaultAudioPool } from './defaultAudios';

export const REACTION_OPTIONS = [
  { id: 'laugh', emoji: '😂', label: 'Me hizo reír', points: 25 },
  { id: 'disaster', emoji: '😭', label: 'Qué desastre', points: 20 },
  { id: 'star', emoji: '⭐', label: 'Excelente imitación', points: 35 },
  { id: 'rofl', emoji: '🤣', label: 'No puedo más', points: 30 },
];

/**
 * Elige un desafío aleatorio del catálogo evitando repetir audios ya usados.
 */
export function pickSharedRoundChallenge(catalog, usedIds = []) {
  const pool = buildDefaultAudioPool(catalog);
  if (pool.length === 0) return null;

  const usedSet = new Set(usedIds);
  const available = pool.filter((item) => !usedSet.has(item.id));
  const candidates = available.length > 0 ? available : pool;

  const randomIndex = Math.floor(Math.random() * candidates.length);
  return candidates[randomIndex];
}

/**
 * Convierte un Blob de audio a DataURL Base64 (respaldo si Storage falla).
 */
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Sube la grabación del jugador a Supabase Storage ('game-media') para obtener
 * una URL pública rápida y compatible con todos los dispositivos.
 * Si Storage falla o está offline, devuelve Base64 para enviarlo por Realtime.
 */
export async function uploadImitationTake({
  blob,
  roomCode,
  roundIndex,
  playerId,
}) {
  if (!blob) return null;

  const cleanRoom = (roomCode || 'local').replace(/[^a-zA-Z0-9_-]/g, '');
  const ext = (blob.type || '').includes('mp4') ? 'm4a' : 'webm';
  const filePath = `imitation/${cleanRoom}/r${roundIndex}_${playerId}_${Date.now()}.${ext}`;

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.storage
        .from('game-media')
        .upload(filePath, blob, {
          contentType: blob.type || 'audio/webm',
          upsert: true,
        });

      if (!error) {
        const { data } = supabase.storage
          .from('game-media')
          .getPublicUrl(filePath);
        if (data?.publicUrl) {
          return {
            audioUrl: data.publicUrl,
            storagePath: filePath,
          };
        }
      }
    } catch (err) {
      console.warn('[Imitation] Fallback a Base64 por error en Storage:', err);
    }
  }

  const fallbackUrl = await blobToDataUrl(blob);
  return {
    audioUrl: fallbackUrl,
    storagePath: null,
  };
}

/**
 * Limpia los audios temporales de la sala en Supabase Storage al salir.
 */
export async function cleanupImitationRoomStorage(storagePaths = []) {
  const validPaths = storagePaths.filter(Boolean);
  if (!validPaths.length || !isSupabaseConfigured || !supabase) return;

  try {
    await supabase.storage.from('game-media').remove(validPaths);
  } catch (err) {
    console.warn('[Imitation] No se pudieron limpiar archivos temporales:', err);
  }
}

/**
 * Calcula puntajes de la ronda y otorga distinciones divertidas a cada interpretación.
 */
export function computeRoundResults({
  submissions = [],
  reactions = [],
  votes = {},
}) {
  const validTakes = submissions.filter((s) => !s.skipped && s.audioUrl);

  // Contar votos recibidos por cada jugador: votes = { [voterId]: targetPlayerId }
  const voteCounts = {};
  Object.values(votes).forEach((targetId) => {
    if (targetId) {
      voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
    }
  });

  const enriched = submissions.map((sub) => {
    const playerReactions = reactions.filter(
      (r) => r.targetPlayerId === sub.playerId
    );

    const laughCount = playerReactions.filter(
      (r) => r.emoji === '😂' || r.emoji === '🤣'
    ).length;
    const starCount = playerReactions.filter((r) => r.emoji === '⭐').length;
    const disasterCount = playerReactions.filter((r) => r.emoji === '😭').length;
    const messageCount = playerReactions.filter((r) => Boolean(r.message)).length;
    const votesReceived = voteCounts[sub.playerId] || 0;

    const reactionPoints = playerReactions.reduce((acc, r) => {
      const opt = REACTION_OPTIONS.find((o) => o.emoji === r.emoji);
      return acc + (opt ? opt.points : 15);
    }, 0);

    const baseParticipation = sub.skipped ? 0 : 50;
    const votePoints = votesReceived * 100;
    const roundScore = baseParticipation + reactionPoints + votePoints;

    return {
      ...sub,
      votesReceived,
      laughCount,
      starCount,
      disasterCount,
      messageCount,
      totalReactions: playerReactions.length,
      messages: playerReactions.filter((r) => r.message).map((r) => ({
        senderName: r.senderName,
        text: r.message,
      })),
      roundScore,
      awards: [],
    };
  });

  // Asignar distinciones de la ronda
  if (validTakes.length > 0) {
    const byStarsAndVotes = [...enriched]
      .filter((p) => !p.skipped)
      .sort(
        (a, b) =>
          b.votesReceived * 3 + b.starCount * 2 - (a.votesReceived * 3 + a.starCount * 2)
      );

    if (byStarsAndVotes[0] && (byStarsAndVotes[0].votesReceived > 0 || byStarsAndVotes[0].starCount > 0)) {
      byStarsAndVotes[0].awards.push({
        id: 'closest',
        icon: '⭐',
        title: 'La más parecida al original',
      });
    }

    const byLaughs = [...enriched]
      .filter((p) => !p.skipped)
      .sort((a, b) => b.laughCount - a.laughCount);

    if (byLaughs[0] && byLaughs[0].laughCount > 0) {
      byLaughs[0].awards.push({
        id: 'funniest',
        icon: '😂',
        title: 'La imitación más graciosa',
      });
    }

    const byDrama = [...enriched]
      .filter((p) => !p.skipped)
      .sort((a, b) => b.disasterCount - a.disasterCount);

    if (byDrama[0] && byDrama[0].disasterCount > 0) {
      byDrama[0].awards.push({
        id: 'dramatic',
        icon: '🎭',
        title: 'La interpretación más dramática',
      });
    }

    const withoutAward = enriched.find(
      (p) => !p.skipped && p.awards.length === 0 && (p.totalReactions > 0 || p.messageCount > 0)
    );
    if (withoutAward) {
      withoutAward.awards.push({
        id: 'unexpected',
        icon: '🤯',
        title: 'La más inesperada',
      });
    }
  }

  return enriched.sort((a, b) => b.roundScore - a.roundScore);
}