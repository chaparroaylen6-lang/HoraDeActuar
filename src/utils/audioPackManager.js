// src/utils/audioPackManager.js
import { supabase, isSupabaseConfigured } from './supabaseClient';
import {
  getAudioDurationSec,
  getStoredCustomAudios,
  saveStoredCustomAudio,
} from './defaultAudios';

const SAVED_PACKS_KEY = 'hda_saved_audio_packs_v1';

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function slugifyFileName(text = 'paquete-audios') {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'paquete-audios'
  );
}

/**
 * Devuelve la lista de paquetes importados/creados guardados en este navegador.
 */
export function getSavedAudioPacks() {
  try {
    const raw = localStorage.getItem(SAVED_PACKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedAudioPack(packObject) {
  try {
    const existing = getSavedAudioPacks().filter(
      (p) => p.packId !== packObject.packId
    );
    const updated = [packObject, ...existing].slice(0, 20);
    localStorage.setItem(SAVED_PACKS_KEY, JSON.stringify(updated));
  } catch {
    // Ignorar si el almacenamiento local está lleno
  }
}

/**
 * Elimina un paquete guardado y limpia sus audios del banco personalizado local.
 */
export function deleteSavedAudioPack(packId) {
  const packs = getSavedAudioPacks();
  const target = packs.find((p) => p.packId === packId);
  const remainingPacks = packs.filter((p) => p.packId !== packId);

  try {
    localStorage.setItem(SAVED_PACKS_KEY, JSON.stringify(remainingPacks));
    if (target?.audios?.length) {
      const targetIds = new Set(target.audios.map((a) => a.id));
      const customAudios = getStoredCustomAudios().filter(
        (a) => !targetIds.has(a.id)
      );
      localStorage.setItem(
        'hda_custom_imitation_audios_v1',
        JSON.stringify(customAudios)
      );
    }
  } catch {
    // Ignorar errores de storage
  }

  return remainingPacks;
}

/**
 * Sube un archivo de audio individual a Supabase Storage ('game-media/packs/')
 * para que su URL funcione en cualquier dispositivo al compartir el paquete.
 */
async function uploadPackAudioAsset(file, packSlug) {
  const extMatch = (file.name || '').match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'mp3';
  const storagePath = `packs/${packSlug}/${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)}.${ext}`;

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.storage
        .from('game-media')
        .upload(storagePath, file, {
          contentType: file.type || 'audio/mpeg',
          upsert: true,
        });

      if (!error) {
        const { data } = supabase.storage
          .from('game-media')
          .getPublicUrl(storagePath);
        if (data?.publicUrl) {
          return data.publicUrl;
        }
      }
    } catch (err) {
      console.warn('[AudioPack] Fallback a Base64 al subir item del pack:', err);
    }
  }

  // Respaldo Base64 si no hay conexión a Storage
  return blobToDataUrl(file);
}

/**
 * Crea un paquete completo a partir de los audios cargados por el usuario,
 * lo guarda localmente y descarga el archivo .json listo para compartir.
 */
export async function createAndDownloadAudioPack({
  packName,
  authorName = 'Jugador',
  description = '',
  draftItems = [],
  onProgress,
}) {
  const cleanPackName = (packName || '').trim() || 'Mi Paquete de Audios';
  const packSlug = slugifyFileName(cleanPackName);
  const packId = `pack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const builtAudios = [];

  for (let i = 0; i < draftItems.length; i++) {
    const item = draftItems[i];
    onProgress?.(i + 1, draftItems.length);

    let finalUrl = item.url || '';
    if (item.file) {
      finalUrl = await uploadPackAudioAsset(item.file, packSlug);
    }

    if (!finalUrl) continue;

    const duration = await getAudioDurationSec(finalUrl);
    const cleanTitle =
      (item.title || '').trim() ||
      (item.file?.name || `Audio #${i + 1}`).replace(/\.[^/.]+$/, '');

    const audioEntry = {
      id: `${packId}-audio-${i + 1}`,
      title: cleanTitle,
      name: cleanTitle,
      category: item.category || 'Frases graciosas',
      emoji: item.emoji || '🎙️',
      color: item.color || '#FFD166',
      description:
        description.trim() || `Del paquete "${cleanPackName}" por ${authorName}.`,
      transcript: (item.transcript || '').trim(),
      url: finalUrl,
      audioUrl: finalUrl,
      duration,
      isPreset: false,
      isCustom: true,
      packId,
      packName: cleanPackName,
      uploadedBy: authorName,
    };

    builtAudios.push(audioEntry);
    saveStoredCustomAudio(audioEntry);
  }

  if (builtAudios.length === 0) {
    throw new Error('No se pudo procesar ningún audio válido para el paquete.');
  }

  const packManifest = {
    format: 'hora-de-actuar-pack',
    version: 1,
    packId,
    packName: cleanPackName,
    author: authorName,
    description: description.trim(),
    createdAt: new Date().toISOString(),
    audios: builtAudios,
  };

  persistSavedAudioPack(packManifest);

  // Disparar descarga automática del archivo .json
  const jsonString = JSON.stringify(packManifest, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const downloadUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = `${packSlug}.hda.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);

  return packManifest;
}

/**
 * Lee y valida un archivo .json / .hda.json importado por el usuario en "Cargar audios".
 */
export async function importAudioPackFromFile(file) {
  if (!file) throw new Error('Seleccioná un archivo de paquete (.json).');

  const text = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un paquete JSON válido.');
  }

  const rawAudios = Array.isArray(parsed?.audios)
    ? parsed.audios
    : Array.isArray(parsed)
    ? parsed
    : null;

  if (!rawAudios || rawAudios.length === 0) {
    throw new Error('El paquete no contiene audios válidos.');
  }

  const packId =
    parsed.packId || `pack-imp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const packName =
    (parsed.packName || file.name.replace(/\.hda\.json$|\.json$/i, '')).trim() ||
    'Paquete Importado';
  const author = (parsed.author || 'Comunidad').trim();

  const normalizedAudios = rawAudios
    .filter((a) => Boolean(a?.url || a?.audioUrl))
    .map((a, idx) => {
      const url = a.url || a.audioUrl;
      const title = (a.title || a.name || `Audio #${idx + 1}`).trim();
      return {
        id: a.id || `${packId}-item-${idx + 1}`,
        title,
        name: title,
        category: a.category || 'Frases graciosas',
        emoji: a.emoji || '🎵',
        color: a.color || '#6BBBF6',
        description: a.description || `Paquete "${packName}" (${author})`,
        transcript: (a.transcript || '').trim(),
        url,
        audioUrl: url,
        duration: a.duration || null,
        isPreset: false,
        isCustom: true,
        packId,
        packName,
        uploadedBy: author,
      };
    });

  if (normalizedAudios.length === 0) {
    throw new Error('Ningún audio del paquete tiene una URL o archivo reproducible.');
  }

  normalizedAudios.forEach((entry) => saveStoredCustomAudio(entry));

  const savedPack = {
    format: 'hora-de-actuar-pack',
    version: 1,
    packId,
    packName,
    author,
    description: parsed.description || '',
    createdAt: parsed.createdAt || new Date().toISOString(),
    audios: normalizedAudios,
  };

  persistSavedAudioPack(savedPack);
  return savedPack;
}