// src/components/game/AudioWaveform.jsx
import React, { useEffect, useState } from 'react';

const BAR_WEIGHTS = [0.42, 0.78, 1.0, 0.65, 0.92, 0.55, 0.88, 0.48, 0.95, 0.7, 0.82, 0.45];

const COLOR_CLASSES = {
  jordy: 'bg-[#6BBBF6] shadow-[0_0_10px_rgba(107,187,246,0.7)]',
  ultraviolet: 'bg-[#BC4AC6] shadow-[0_0_12px_rgba(188,74,198,0.8)]',
  mintie: 'bg-[#ADF1C6] shadow-[0_0_12px_rgba(173,241,198,0.8)]',
  sand: 'bg-[#C1B3F1] shadow-[0_0_10px_rgba(193,179,241,0.65)]',
};

export function AudioWaveform({
  level = 0,
  isActive = false,
  mediaStream = null,
  color = 'jordy',
  height = 44,
}) {
  const [liveLevel, setLiveLevel] = useState(level);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!mediaStream || !isActive) {
      setLiveLevel(level);
      return;
    }

    let audioCtx;
    let analyser;
    let source;
    let rafId;

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source = audioCtx.createMediaStreamSource(mediaStream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const update = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((sum, v) => sum + v, 0) / dataArray.length;
        const normalized = Math.min(100, Math.round((avg / 140) * 100));
        setLiveLevel(normalized);
        rafId = requestAnimationFrame(update);
      };
      rafId = requestAnimationFrame(update);
    } catch {
      setLiveLevel(level);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (source) source.disconnect();
      if (audioCtx && audioCtx.state !== 'closed') audioCtx.close().catch(() => {});
    };
  }, [mediaStream, isActive, level]);

  useEffect(() => {
    if (!mediaStream) setLiveLevel(level);
  }, [level, mediaStream]);

  useEffect(() => {
    if (!isActive) return;
    const id = setInterval(() => setTick((t) => t + 1), 95);
    return () => clearInterval(id);
  }, [isActive]);

  const effectiveLevel = isActive ? Math.max(18, liveLevel) : 8;
  const barStyle = COLOR_CLASSES[color] || COLOR_CLASSES.jordy;

  return (
    <div
      className="flex items-center justify-center gap-1.5 px-2"
      style={{ height }}
      aria-hidden="true"
    >
      {BAR_WEIGHTS.map((weight, idx) => {
        const wave = isActive ? Math.abs(Math.sin((tick + idx * 1.3) * 0.85)) : 0.2;
        const pct = Math.min(
          100,
          Math.max(14, Math.round(effectiveLevel * weight * (0.45 + wave * 0.75)))
        );

        return (
          <span
            key={idx}
            className={`w-2 rounded-full transition-all duration-100 ${barStyle}`}
            style={{ height: `${pct}%` }}
          />
        );
      })}
    </div>
  );
}
