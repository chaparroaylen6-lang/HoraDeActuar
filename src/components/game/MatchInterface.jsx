// src/components/game/MatchInterface.jsx
import React, { useEffect, useState } from 'react';
import {
  Volume2,
  Mic,
  Square,
  Sparkles,
  Award,
  Radio,
} from 'lucide-react';
import { PlayerTopHud } from './PlayerTopHud';
import { GameStage } from './GameStage';
import { AudioWaveform } from './AudioWaveform';
import { FortuneWheelPhase } from './FortuneWheelPhase';

function SoundIllustrationBadge() {
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-white bg-[#6BBBF6] text-[#1B103A] shadow-lg">
      <Volume2 className="h-7 w-7 stroke-[2.6]" />
    </div>
  );
}

export function MatchInterface({
  phase = 'ANNOUNCE', // 'ANNOUNCE' | 'RECORDING' | 'PLAYBACK' | 'WHEEL'
  round = 1,
  totalRounds = 4,
  players = [],
  activePlayerId,
  localPlayerId,
  soundChallenge = {
    title: 'Sonido Misterioso',
    description: 'Escucha con atención e imítalo lo mejor posible.',
    isPlaying: false,
  },
  recordingState = {
    countdown: null,
    timeLeft: 10,
    totalTime: 10,
    audioLevel: 0,
    mediaStream: null,
    isRecording: true,
  },
  playbackState = {
    playerId: null,
    isPlaying: true,
    audioLevel: 55,
    earnedScore: 0,
    ratingLabel: '¡Genial!',
  },
  wheelState = {
    segments: undefined,
    targetIndex: 0,
    isSpinning: false,
    result: null,
    requiresTargetPlayer: false,
  },
  onPlaySound,
  onStopRecording,
  onSpinWheel,
  onSelectWheelTarget,
}) {
  const featuredPlayerId =
    phase === 'PLAYBACK'
      ? playbackState?.playerId || activePlayerId
      : activePlayerId;

  const featuredPlayer = players.find((p) => p.id === featuredPlayerId);
  const isLocalTurn = !activePlayerId || activePlayerId === localPlayerId;

  const [animatedEarned, setAnimatedEarned] = useState(0);
  useEffect(() => {
    if (phase !== 'PLAYBACK') {
      setAnimatedEarned(0);
      return;
    }
    const target = playbackState?.earnedScore || 0;
    if (target <= 0) {
      setAnimatedEarned(0);
      return;
    }
    const duration = 650;
    const startTime = performance.now();
    let rafId;
    const tick = (now) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setAnimatedEarned(Math.round(target * eased));
      if (p < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, playbackState?.earnedScore, playbackState?.playerId]);

  const timeLeft = Math.max(0, recordingState?.timeLeft ?? 0);
  const totalTime = Math.max(1, recordingState?.totalTime ?? 10);
  const progressPct = Math.min(100, Math.max(0, (timeLeft / totalTime) * 100));

  const isStageTalking =
    (phase === 'RECORDING' && Boolean(recordingState?.isRecording)) ||
    (phase === 'PLAYBACK' && Boolean(playbackState?.isPlaying));

  const countdownVal = recordingState?.countdown;

  return (
    <div className="party-stage-bg relative flex min-h-screen w-full flex-col justify-between overflow-hidden text-white">
      {/* ================================================================= */}
      {/* ZONA A: HUD SUPERIOR DE JUGADORES                                 */}
      {/* ================================================================= */}
      <PlayerTopHud
        players={players}
        activePlayerId={featuredPlayerId}
        localPlayerId={localPlayerId}
        phase={phase}
        round={round}
        totalRounds={totalRounds}
      />

      {/* ================================================================= */}
      {/* ZONA B: ESCENARIO CENTRAL                                         */}
      {/* ================================================================= */}
      <GameStage
        players={players}
        activePlayerId={featuredPlayerId}
        localPlayerId={localPlayerId}
        phase={phase}
        isTalking={isStageTalking}
      >
        {/* Cuenta regresiva gigante en RECORDING */}
        {phase === 'RECORDING' && countdownVal !== null && countdownVal !== undefined && (
          <div
            key={String(countdownVal)}
            className="party-countdown-pop pointer-events-none flex h-32 w-32 items-center justify-center rounded-full border-8 border-white bg-[#BC4AC6] shadow-[0_0_50px_rgba(188,74,198,0.9)]"
          >
            <span className="text-5xl font-black tracking-tight text-white">
              {countdownVal === 0 ? '¡GO!' : countdownVal}
            </span>
          </div>
        )}

        {/* Ruleta central en fase WHEEL */}
        {phase === 'WHEEL' && (
          <FortuneWheelPhase
            segments={wheelState?.segments}
            targetIndex={wheelState?.targetIndex ?? 0}
            isSpinning={Boolean(wheelState?.isSpinning)}
            result={wheelState?.result || null}
            requiresTargetPlayer={Boolean(wheelState?.requiresTargetPlayer)}
            players={players}
            localPlayerId={localPlayerId}
            activePlayerId={activePlayerId}
            onSpinWheel={onSpinWheel}
            onSelectTarget={onSelectWheelTarget}
          />
        )}
      </GameStage>

      {/* ================================================================= */}
      {/* ZONA C: CONSOLA INFERIOR DINÁMICA POR FASE                        */}
      {/* ================================================================= */}
      <footer className="relative z-30 border-t border-[#C1B3F1]/25 bg-[#1B103A]/92 px-4 py-4 backdrop-blur-md sm:px-8">
        <div className="mx-auto max-w-4xl">
          {/* --------------------------------------------------------------- */}
          {/* FASE 1: ANNOUNCE — Presentación del sonido                      */}
          {/* --------------------------------------------------------------- */}
          {phase === 'ANNOUNCE' && (
            <div
              key="announce"
              className="party-panel-enter flex flex-col items-center justify-between gap-4 rounded-3xl border-2 border-[#6BBBF6]/60 bg-[#25175E]/95 p-4 shadow-xl sm:flex-row"
            >
              <div className="flex items-center gap-3.5 text-center sm:text-left">
                <SoundIllustrationBadge />
                <div>
                  <span className="inline-block rounded-full bg-[#6BBBF6]/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#6BBBF6]">
                    Desafío Sonoro • Ronda {round}
                  </span>
                  <h2 className="mt-0.5 text-lg font-black text-white sm:text-xl">
                    {soundChallenge?.title || '¡Escucha el sonido!'}
                  </h2>
                  <p className="text-xs font-medium text-[#C1B3F1]">
                    {soundChallenge?.description || 'Memoriza el ritmo y tono para imitarlo.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <AudioWaveform
                  level={soundChallenge?.isPlaying ? 72 : 12}
                  isActive={Boolean(soundChallenge?.isPlaying)}
                  color="jordy"
                  height={38}
                />

                {onPlaySound && (
                  <button
                    type="button"
                    onClick={onPlaySound}
                    className="party-btn-3d flex items-center gap-2 rounded-2xl border-2 border-white bg-[#6BBBF6] px-5 py-3 text-xs font-black uppercase tracking-wide text-[#1B103A] shadow-[0_4px_0_#2B6CB0] sm:text-sm"
                  >
                    <Volume2 className="h-5 w-5" />
                    {soundChallenge?.isPlaying ? 'Reproduciendo...' : 'Escuchar'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* FASE 2: RECORDING — Grabación de imitación                      */}
          {/* --------------------------------------------------------------- */}
          {phase === 'RECORDING' && (
            <div
              key="recording"
              className="party-panel-enter space-y-3 rounded-3xl border-2 border-[#BC4AC6] bg-[#25175E]/95 p-4 shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="party-rec-pulse flex h-9 w-9 items-center justify-center rounded-full bg-[#BC4AC6] text-white">
                    <Mic className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#BC4AC6] px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
                        RECORDING
                      </span>
                      <span className="text-xs font-bold text-[#C1B3F1]">
                        {isLocalTurn
                          ? '¡Tu micrófono está en vivo! Imita el sonido'
                          : `Turno de ${featuredPlayer?.name || 'otro jugador'}`}
                      </span>
                    </div>
                  </div>
                </div>

                <AudioWaveform
                  level={recordingState?.audioLevel ?? 0}
                  isActive={Boolean(recordingState?.isRecording)}
                  mediaStream={recordingState?.mediaStream || null}
                  color="ultraviolet"
                  height={36}
                />

                <div className="flex items-center gap-3">
                  <span className="font-mono text-lg font-black text-[#ADF1C6]">
                    {timeLeft.toFixed(1)}s
                  </span>

                  {isLocalTurn && onStopRecording && (
                    <button
                      type="button"
                      onClick={onStopRecording}
                      className="party-btn-3d flex items-center gap-1.5 rounded-xl border-2 border-white bg-[#ADF1C6] px-3.5 py-2 text-xs font-black uppercase text-[#1B103A]"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Listo
                    </button>
                  )}
                </div>
              </div>

              {/* Barra de progreso del tiempo disponible */}
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/15 p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    progressPct > 35
                      ? 'bg-gradient-to-r from-[#ADF1C6] to-[#6BBBF6]'
                      : 'bg-gradient-to-r from-[#BC4AC6] to-[#8B40F2]'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* FASE 3: PLAYBACK — Reproducción y puntuación                    */}
          {/* --------------------------------------------------------------- */}
          {phase === 'PLAYBACK' && (
            <div
              key={`playback_${featuredPlayerId}`}
              className="party-panel-enter flex flex-col items-center justify-between gap-4 rounded-3xl border-2 border-[#ADF1C6]/70 bg-[#25175E]/95 p-4 shadow-xl sm:flex-row"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ADF1C6] text-[#1B103A] shadow-md">
                  <Radio className="h-6 w-6" />
                </span>
                <div>
                  <span className="rounded-md bg-[#ADF1C6]/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#ADF1C6]">
                    PLAYBACK • IMITACIÓN
                  </span>
                  <h3 className="mt-0.5 text-lg font-black text-white">
                    {featuredPlayer?.name || 'Participante'}
                  </h3>
                </div>
              </div>

              <AudioWaveform
                level={playbackState?.audioLevel ?? 60}
                isActive={Boolean(playbackState?.isPlaying)}
                color="mintie"
                height={40}
              />

              {/* Puntuación obtenida animada */}
              <div className="flex items-center gap-3 rounded-2xl border-2 border-[#ADF1C6]/60 bg-[#4B65D4]/60 px-4 py-2">
                <Award className="h-6 w-6 text-[#ADF1C6]" />
                <div className="text-right">
                  <span className="block text-[10px] font-black uppercase tracking-wider text-[#6BBBF6]">
                    {playbackState?.ratingLabel || '¡Evaluado!'}
                  </span>
                  <span className="font-mono text-xl font-black text-[#ADF1C6]">
                    +{animatedEarned} pts
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* FASE 4: WHEEL — Barra informativa inferior                      */}
          {/* --------------------------------------------------------------- */}
          {phase === 'WHEEL' && (
            <div
              key="wheel-footer"
              className="party-panel-enter flex items-center justify-center gap-2.5 rounded-2xl border border-[#C1B3F1]/40 bg-[#25175E]/90 px-4 py-3 text-center"
            >
              <Sparkles className="h-5 w-5 text-[#ADF1C6]" />
              <p className="text-xs font-extrabold text-[#C1B3F1] sm:text-sm">
                {wheelState?.result
                  ? wheelState.requiresTargetPlayer
                    ? 'Selecciona a un jugador en el escenario para aplicar el efecto.'
                    : '¡Efecto aplicado! Preparando la siguiente ronda...'
                  : `¡Gira la ruleta sorpresa de la ronda ${round}!`}
              </p>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
