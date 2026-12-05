// src/utils/dubbingAudioTransfer.js

const MAX_CHUNK_CHARS = 45000; // ~33 KB por mensaje, seguro para Supabase Broadcast

/**
 * Devuelve el mejor formato de audio soportado por el navegador actual
 * priorizando codecs ligeros para voz.
 */
export function getOptimalAudioMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

/**
 * Opciones recomendadas para MediaRecorder: 32 kbps ofrece voz nítida
 * ocupando ~4 KB por segundo de grabación.
 */
export function getVoiceRecorderOptions() {
  const mimeType = getOptimalAudioMimeType();
  return mimeType
    ? { mimeType, audioBitsPerSecond: 32000 }
    : { audioBitsPerSecond: 32000 };
}

/**
 * Convierte un Blob de audio a una cadena Base64 pura (sin cabecera data:).
 */
export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Reconstruye un Blob binario y su ObjectURL desde Base64 puro.
 */
export function base64ToAudioBlob(base64Data, mimeType = 'audio/webm') {
  const cleanBase64 = base64Data.includes(',')
    ? base64Data.split(',')[1]
    : base64Data;

  const byteCharacters = atob(cleanBase64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  const audioUrl = URL.createObjectURL(blob);

  return { blob, audioUrl };
}

/**
 * Serializa una toma grabada y la envía por broadcastEvent.
 * Si el audio es largo (ej. monólogos de 15-20s), lo divide en fragmentos
 * para evitar que Supabase descarte el paquete.
 */
export async function sendTakeOverBroadcast(takeData, broadcastEvent) {
  if (!takeData?.audioBlob || typeof broadcastEvent !== 'function') return;

  const mimeType = takeData.audioBlob.type || 'audio/webm';
  const base64 = await blobToBase64(takeData.audioBlob);

  const meta = {
    dialogueId: takeData.dialogueId,
    characterId: takeData.characterId,
    characterName: takeData.characterName,
    userId: takeData.userId,
    userName: takeData.userName,
    start: takeData.start,
    duration: takeData.duration,
    mimeType,
  };

  // Si entra en un solo mensaje, enviarlo directamente
  if (base64.length <= MAX_CHUNK_CHARS) {
    await broadcastEvent('DUBBING_REMOTE_TAKE', {
      take: {
        ...meta,
        audioBase64: base64,
      },
    });
    return;
  }

  // Si excede el tamaño seguro, dividir en fragmentos ordenados
  const transferId = `${takeData.dialogueId}-${Date.now()}`;
  const totalChunks = Math.ceil(base64.length / MAX_CHUNK_CHARS);

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const startOffset = chunkIndex * MAX_CHUNK_CHARS;
    const chunkData = base64.slice(startOffset, startOffset + MAX_CHUNK_CHARS);

    await broadcastEvent('DUBBING_REMOTE_TAKE_CHUNK', {
      transferId,
      chunkIndex,
      totalChunks,
      chunkData,
      meta: chunkIndex === 0 ? meta : null,
    });
  }
}

/**
 * Crea un receptor con buffer interno para reconstruir tomas simples o fragmentadas
 * recibidas desde otros jugadores de la sala.
 */
export function createRemoteTakeReceiver(onTakeReady) {
  const pendingTransfers = new Map();

  return function handleBroadcastTakeEvent(type, data) {
    if (type === 'DUBBING_REMOTE_TAKE' && data?.take?.audioBase64) {
      const { audioBase64, mimeType, ...meta } = data.take;
      const { blob, audioUrl } = base64ToAudioBlob(audioBase64, mimeType);
      onTakeReady({
        ...meta,
        audioBlob: blob,
        audioUrl,
      });
      return true;
    }

    if (type === 'DUBBING_REMOTE_TAKE_CHUNK' && data?.transferId) {
      const { transferId, chunkIndex, totalChunks, chunkData, meta } = data;

      if (!pendingTransfers.has(transferId)) {
        pendingTransfers.set(transferId, {
          chunks: new Array(totalChunks),
          receivedCount: 0,
          meta: null,
          createdAt: Date.now(),
        });
      }

      const entry = pendingTransfers.get(transferId);
      if (meta) entry.meta = meta;

      if (entry.chunks[chunkIndex] === undefined) {
        entry.chunks[chunkIndex] = chunkData;
        entry.receivedCount += 1;
      }

      if (entry.receivedCount === totalChunks && entry.meta) {
        const fullBase64 = entry.chunks.join('');
        pendingTransfers.delete(transferId);

        const { blob, audioUrl } = base64ToAudioBlob(
          fullBase64,
          entry.meta.mimeType
        );
        onTakeReady({
          ...entry.meta,
          audioBlob: blob,
          audioUrl,
        });
      }
      return true;
    }

    return false;
  };
}

/**
 * Libera de memoria las URLs temporales (ObjectURL) cuando se reinicia
 * una grabación o se abandona la sala.
 */
export function revokeAllTakeUrls(recordingsByDialogue = {}) {
  Object.values(recordingsByDialogue).forEach((take) => {
    if (take?.audioUrl && take.audioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(take.audioUrl);
    }
  });
}