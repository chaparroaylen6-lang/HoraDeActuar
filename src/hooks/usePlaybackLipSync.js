// src/hooks/usePlaybackLipSync.js
import { useState, useRef, useEffect } from 'react';

// Evita error de Web Audio si un <audio> se conecta más de una vez
const connectedElements = new WeakMap();

export function usePlaybackLipSync(audioRef, threshold = 16) {
  const [isPlayingSpeaking, setIsPlayingSpeaking] = useState(false);
  const rafRef = useRef(null);

  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    let analyser = null;
    let dataArray = null;

    const setupAnalyzer = () => {
      if (connectedElements.has(audioEl)) {
        const existing = connectedElements.get(audioEl);
        if (existing.ctx.state === 'suspended') {
          existing.ctx.resume();
        }
        analyser = existing.analyser;
        dataArray = new Uint8Array(analyser.frequencyBinCount);
        return;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audioEl);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;

      source.connect(analyser);
      analyser.connect(ctx.destination);

      connectedElements.set(audioEl, { ctx, analyser });
      dataArray = new Uint8Array(analyser.frequencyBinCount);
    };

    const tick = () => {
      if (!analyser || audioEl.paused || audioEl.ended) {
        setIsPlayingSpeaking(false);
        return;
      }
      analyser.getByteFrequencyData(dataArray);
      const avg = dataArray.reduce((acc, v) => acc + v, 0) / dataArray.length;
      setIsPlayingSpeaking(avg > threshold);
      rafRef.current = requestAnimationFrame(tick);
    };

    const handlePlay = () => {
      setupAnalyzer();
      tick();
    };

    const handleStop = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setIsPlayingSpeaking(false);
    };

    audioEl.addEventListener('play', handlePlay);
    audioEl.addEventListener('pause', handleStop);
    audioEl.addEventListener('ended', handleStop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioEl.removeEventListener('play', handlePlay);
      audioEl.removeEventListener('pause', handleStop);
      audioEl.removeEventListener('ended', handleStop);
    };
  }, [audioRef, threshold]);

  return isPlayingSpeaking;
}