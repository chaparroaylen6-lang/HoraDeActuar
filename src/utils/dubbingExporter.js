// src/utils/dubbingExporter.js
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance = null;

async function getFFmpeg(onProgress) {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }

  const ffmpeg = new FFmpeg();

  ffmpeg.on('progress', ({ progress }) => {
    if (onProgress && typeof progress === 'number') {
      const pct = Math.min(99, Math.max(0, Math.round(progress * 100)));
      onProgress(pct);
    }
  });

  // Cargamos el núcleo single-thread 0.12.6 (compatible con todos los navegadores sin requerir cabeceras COOP/COEP)
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  });

  ffmpegInstance = ffmpeg;
  return ffmpeg;
}

function getVideoDurationFromUrl(videoUrl) {
  return new Promise((resolve) => {
    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.src = videoUrl;
    tempVideo.onloadedmetadata = () => {
      resolve(tempVideo.duration || 10);
    };
    tempVideo.onerror = () => resolve(10);
  });
}

// Convierte un AudioBuffer renderizado en un archivo WAV PCM de 16 bits
function audioBufferToWavBlob(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/**
 * Mezcla todas las voces grabadas en sus milisegundos exactos dentro de una única pista WAV
 */
async function buildSynchronizedAudioTrack(totalDurationSec, scriptLines, recordings) {
  const sampleRate = 44100;
  const totalSamples = Math.max(sampleRate, Math.ceil(totalDurationSec * sampleRate));
  const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);

  // Compresor suave para equilibrar el volumen entre distintos micrófonos
  const compressor = offlineCtx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 12;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.005;
  compressor.release.value = 0.15;
  compressor.connect(offlineCtx.destination);

  for (const line of scriptLines) {
    const rec = recordings[line.id];
    if (!rec) continue;

    try {
      const arrayBuffer = rec.blob
        ? await rec.blob.arrayBuffer()
        : await (await fetch(rec.url)).arrayBuffer();

      const decodedBuffer = await offlineCtx.decodeAudioData(arrayBuffer);

      const source = offlineCtx.createBufferSource();
      source.buffer = decodedBuffer;

      // Recorta la duración del clip si excede el intervalo asignado en el guion
      const maxAllowedDuration = Math.max(0.2, line.endTime - line.startTime + 0.35);
      const startAt = Math.max(0, Number(line.startTime) || 0);

      source.connect(compressor);
      source.start(startAt, 0, Math.min(decodedBuffer.duration, maxAllowedDuration));
    } catch (err) {
      console.warn(`No se pudo decodificar la línea ${line.id}:`, err);
    }
  }

  const renderedBuffer = await offlineCtx.startRendering();
  return audioBufferToWavBlob(renderedBuffer);
}

/**
 * Genera el video final MP4 sin el audio original y con todas las voces de los participantes
 */
export async function exportDubbedMp4({
  videoFile,
  videoUrl,
  scriptLines,
  recordings,
  onStatusChange,
  onProgress,
}) {
  onStatusChange?.('Sincronizando las voces en sus tiempos exactos...');
  onProgress?.(10);

  const durationSec = await getVideoDurationFromUrl(videoUrl);
  const mixedAudioWav = await buildSynchronizedAudioTrack(
    durationSec,
    scriptLines,
    recordings
  );

  onStatusChange?.('Cargando motor de video FFmpeg en tu navegador...');
  onProgress?.(25);

  const ffmpeg = await getFFmpeg((ffmpegPct) => {
    // Mapea el progreso de FFmpeg entre 40% y 98%
    const mapped = 40 + Math.round(ffmpegPct * 0.58);
    onProgress?.(mapped);
  });

  onStatusChange?.('Eliminando audio original y ensamblando MP4 final...');
  onProgress?.(40);

  const inputExt = videoFile?.name?.split('.').pop()?.toLowerCase() || 'mp4';
  const inputVideoName = `input_scene.${inputExt}`;
  const inputAudioName = 'dubbed_voices.wav';
  const outputVideoName = 'doblaje_final.mp4';

  await ffmpeg.writeFile(inputVideoName, await fetchFile(videoFile || videoUrl));
  await ffmpeg.writeFile(inputAudioName, await fetchFile(mixedAudioWav));

  // Intento 1 (Ultra rápido): Copia el flujo de video sin re-codificar y reemplaza solo el audio
  let exitCode = await ffmpeg.exec([
    '-i', inputVideoName,
    '-i', inputAudioName,
    '-map', '0:v:0',   // Toma únicamente el video original (descarta audio original)
    '-map', '1:a:0',   // Toma únicamente la mezcla de voces de los participantes
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    '-y',
    outputVideoName,
  ]);

  // Intento 2 (Fallback): Si el video original era .webm (VP8/VP9), re-codifica video a H.264 para asegurar MP4 válido
  if (exitCode !== 0) {
    onStatusChange?.('Convirtiendo formato de video a MP4 compatible...');
    exitCode = await ffmpeg.exec([
      '-i', inputVideoName,
      '-i', inputAudioName,
      '-map', '0:v:0',
      '-map', '1:a:0',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      '-y',
      outputVideoName,
    ]);
  }

  if (exitCode !== 0) {
    throw new Error('FFmpeg no pudo generar el archivo MP4 final.');
  }

  const outputData = await ffmpeg.readFile(outputVideoName);
  const mp4Blob = new Blob([outputData.buffer], { type: 'video/mp4' });
  const mp4Url = URL.createObjectURL(mp4Blob);

  // Limpiar memoria virtual de FFmpeg
  await ffmpeg.deleteFile(inputVideoName).catch(() => {});
  await ffmpeg.deleteFile(inputAudioName).catch(() => {});
  await ffmpeg.deleteFile(outputVideoName).catch(() => {});

  onProgress?.(100);
  onStatusChange?.('¡Doblaje listo para descargar!');

  return { mp4Url, mp4Blob };
}