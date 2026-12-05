// src/utils/mediaStorage.js
import { supabase, isSupabaseConfigured } from './supabaseClient';

/**
 * Sube un audio o video a Supabase Storage y devuelve su URL pública.
 * Si Supabase no está configurado, devuelve una ObjectURL local.
 */
export async function uploadRoomMedia(roomCode, fileOrBlob, prefix = 'media') {
  if (!isSupabaseConfigured || !supabase) {
    return URL.createObjectURL(fileOrBlob);
  }

  const mime = fileOrBlob.type || 'audio/webm';
  let ext = 'webm';
  if (mime.includes('mp4')) ext = 'mp4';
  else if (mime.includes('quicktime')) ext = 'mov';
  else if (mime.includes('matroska')) ext = 'mkv';
  else if (mime.includes('x-msvideo')) ext = 'avi';
  else if (mime.includes('wav')) ext = 'wav';
  else if (mime.includes('mpeg') || mime.includes('mp3')) ext = 'mp3';
  else if (mime.includes('ogg')) ext = 'ogg';

  const filePath = `${roomCode}/${prefix}_${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from('game-media')
    .upload(filePath, fileOrBlob, {
      contentType: mime,
      upsert: false,
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from('game-media').getPublicUrl(filePath);
  return data.publicUrl;
}

/**
 * Elimina todos los archivos temporales de una sala cuando el anfitrión la cierra.
 */
export async function cleanupRoomMedia(roomCode) {
  if (!isSupabaseConfigured || !supabase || !roomCode) return;

  const pathsToDelete = [];
  const pageSize = 100;
  let offset = 0;

  while (true) {
    const { data: files, error } = await supabase.storage
      .from('game-media')
      .list(roomCode, { limit: pageSize, offset });

    if (error) throw error;
    if (!files || files.length === 0) break;

    pathsToDelete.push(...files.map((file) => `${roomCode}/${file.name}`));
    if (files.length < pageSize) break;
    offset += files.length;
  }

  for (let i = 0; i < pathsToDelete.length; i += pageSize) {
    const { error } = await supabase.storage
      .from('game-media')
      .remove(pathsToDelete.slice(i, i + pageSize));
    if (error) throw error;
  }
}