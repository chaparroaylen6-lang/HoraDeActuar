// src/utils/imitationGameLogic.js
import { generateRandomAvatar } from './playerSession';

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Reparte audios a los jugadores garantizando que nadie reciba un audio subido por sí mismo
 * (siempre que existan audios de otros participantes).
 */
export function assignAudiosForRound(players, audioPool, usedAudioIds = new Set()) {
  const assignments = {};
  let availablePool = audioPool.filter((a) => !usedAudioIds.has(a.id));

  // Si ya se usaron todos los audios en rondas previas, reciclamos el banco completo
  if (availablePool.length < players.length) {
    availablePool = [...audioPool];
  }

  const remaining = [...availablePool];

  for (const player of players) {
    // Filtrar audios que NO pertenezcan a este jugador
    let candidates = remaining.filter((a) => a.ownerId !== player.id);

    // Fallback por si el anfitrión jugó solo con sus propios audios de prueba
    if (candidates.length === 0) {
      candidates = remaining.length > 0 ? remaining : audioPool;
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    assignments[player.id] = chosen;

    // Sacar el audio elegido de los disponibles de esta ronda para evitar duplicados
    const idx = remaining.findIndex((a) => a.id === chosen.id);
    if (idx !== -1) remaining.splice(idx, 1);
  }

  return assignments;
}

// Genera un sintetizador corto en WAV en memoria para probar el modo multijugador localmente
export function createSampleSynthAudio(id, title, ownerId, ownerName, baseFreq = 260) {
  const sampleRate = 22050;
  const duration = 2.4;
  const numSamples = Math.floor(sampleRate * duration);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Crea 3 sílabas entonadas distintas (sube y baja el tono) para probar tono y ritmo
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let env = 0;
    let freq = baseFreq;

    if (t > 0.15 && t < 0.65) {
      env = Math.sin(((t - 0.15) / 0.5) * Math.PI);
      freq = baseFreq;
    } else if (t > 0.85 && t < 1.35) {
      env = Math.sin(((t - 0.85) / 0.5) * Math.PI);
      freq = baseFreq * 1.35; // Sube el tono
    } else if (t > 1.55 && t < 2.2) {
      env = Math.sin(((t - 1.55) / 0.65) * Math.PI);
      freq = baseFreq * 0.85; // Baja el tono
    }

    const sample = Math.sin(2 * Math.PI * freq * t) * env * 0.6;
    view.setInt16(44 + i * 2, sample * 0x7fff, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return {
    id,
    title,
    ownerId,
    ownerName,
    url: URL.createObjectURL(blob),
  };
}

export function createMockBotPlayers() {
  return [
    { id: 'bot-1', name: 'Sofi (Bot)', avatar: generateRandomAvatar(), score: 0, isBot: true },
    { id: 'bot-2', name: 'Mateo (Bot)', avatar: generateRandomAvatar(), score: 0, isBot: true },
  ];
}