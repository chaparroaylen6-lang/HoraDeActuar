// src/utils/mobileHelpers.js

let isAudioUnlocked = false;
let wakeLockSentinel = null;

/**
 * Desbloquea Web Audio API y HTML5 Audio tras el primer toque o clic del usuario.
 * Indispensable para que iOS Safari y Android Chrome permitan reproducir voces sincronizadas en el Cine.
 */
export function setupMobileAudioUnlock() {
  if (typeof window === 'undefined') return;

  const unlock = () => {
    if (isAudioUnlocked) return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
      }
      isAudioUnlocked = true;
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('pointerdown', unlock);
    } catch {
      // Se reintentará en la siguiente interacción
    }
  };

  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('pointerdown', unlock, { passive: true });
}

/**
 * Mantiene la pantalla encendida durante la partida (si el navegador soporta Screen Wake Lock API).
 */
export async function keepScreenAwake(enable = true) {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;

  try {
    if (enable && !wakeLockSentinel) {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
      });
    } else if (!enable && wakeLockSentinel) {
      await wakeLockSentinel.release();
      wakeLockSentinel = null;
    }
  } catch {
    // Algunos dispositivos en modo ahorro de batería rechazan WakeLock silenciosamente
  }
}