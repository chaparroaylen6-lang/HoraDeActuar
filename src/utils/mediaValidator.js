// src/utils/mediaValidator.js

export const MEDIA_LIMITS = {
  AUDIO_MAX_MB: 5,
  AUDIO_MAX_SEC: 15,
  VIDEO_MAX_MB: 30,
  VIDEO_MAX_SEC: 90,
};

function readMediaDuration(file, tagName) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement(tagName);
    el.preload = 'metadata';
    el.src = url;

    el.onloadedmetadata = () => {
      const duration = el.duration;
      URL.revokeObjectURL(url);
      resolve(duration);
    };

    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('El formato del archivo no es compatible con el navegador.'));
    };
  });
}

export async function validateAudioFile(file) {
  if (!file) return { valid: false, error: 'No se seleccionó ningún archivo.' };

  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > MEDIA_LIMITS.AUDIO_MAX_MB) {
    return {
      valid: false,
      error: `El audio pesa ${sizeMb.toFixed(1)} MB. El máximo permitido es ${MEDIA_LIMITS.AUDIO_MAX_MB} MB.`,
    };
  }

  try {
    const duration = await readMediaDuration(file, 'audio');
    if (duration > MEDIA_LIMITS.AUDIO_MAX_SEC) {
      return {
        valid: false,
        error: `El audio dura ${Math.ceil(duration)}s. Debe durar máximo ${MEDIA_LIMITS.AUDIO_MAX_SEC} segundos.`,
      };
    }
    return { valid: true, duration };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

export async function validateVideoFile(file) {
  if (!file) return { valid: false, error: 'No se seleccionó ningún video.' };

  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > MEDIA_LIMITS.VIDEO_MAX_MB) {
    return {
      valid: false,
      error: `El video pesa ${sizeMb.toFixed(1)} MB. Usa un clip de máximo ${MEDIA_LIMITS.VIDEO_MAX_MB} MB (720p recomendado).`,
    };
  }

  try {
    const duration = await readMediaDuration(file, 'video');
    if (duration > MEDIA_LIMITS.VIDEO_MAX_SEC) {
      return {
        valid: false,
        error: `El video dura ${Math.ceil(duration)}s. El máximo para doblaje es de ${MEDIA_LIMITS.VIDEO_MAX_SEC} segundos.`,
      };
    }
    return { valid: true, duration };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}