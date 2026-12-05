// src/components/game/PlayerTopHud.jsx
import React, { useEffect, useRef, useState } from 'react';
import { Mic, Volume2, Sparkles, Trophy } from 'lucide-react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';
import { DEFAULT_AVATAR } from '../../utils/playerSession';

function AnimatedScoreNumber({ value }) {
  const [displayValue, setDisplayValue] = useState(value || 0);
  const prevRef = useRef(value || 0);

  useEffect(() => {
    const start = prevRef.current;
    const end = value || 0;
    if (start === end) return;

    const duration = 550;
    const startTime = performance.now();
    let frameId;

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevRef.current = end;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <span>{displayValue.toLocaleString()}</span>;
}

function PlayerHudCard({ player, isActive, isLocal, phase, rank }) {
  const [deltaBadge, setDeltaBadge] = useState(null);
  const lastScoreRef = useRef(player.score || 0);

  useEffect(() => {
    const current = player.score || 0;
    const diff = current - lastScoreRef.current;
    if (diff > 0) {
      setDeltaBadge(`+${diff}`);
      const t = setTimeout(() => setDeltaBadge(null), 1500);
      lastScoreRef.current = current;
      return () => clearTimeout(t);
    }
    lastScoreRef.current = current;
  }, [player.score]);

  const statusText = (() => {
    if (isActive && phase === 'RECORDING') return 'Grabando';
    if (isActive && phase === 'PLAYBACK') return 'Sonando';
    if (isActive && phase === 'WHEEL') return 'Ruleta';
    if (player.status) return player.status;
    return null;
  })();

  return (
    <div
      className={`relative flex min-w-[148px] items-center gap-2.5 rounded-2xl border-2 px-3 py-1.5 transition-all duration-200 select-none ${
        isActive
          ? 'scale-105 border-[#ADF1C6] bg-gradient-to-r from-[#8B40F2]/85 via-[#4B65D4]/90 to-[#1E1347]/95 shadow-[0_0_22px_rgba(173,241,198,0.55)]'
          : 'border-[#C1B3F1]/25 bg-[#1E1347]/80 text-white shadow-md backdrop-blur-xs'
      }`}
    >
      {/* Insignia flotante de puntos ganados */}
      {deltaBadge && (
        <span className="party-score-float pointer-events-none absolute -bottom-5 right-3 z-30 rounded-full bg-[#ADF1C6] px-2 py-0.5 text-xs font-black text-[#1B103A] shadow-md">
          {deltaBadge}
        </span>
      )}

      {/* Avatar en primer plano */}
      <div
        className={`relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 ${
          isActive
            ? 'border-[#ADF1C6] bg-[#ADF1C6]/25'
            : 'border-[#C1B3F1]/30 bg-[#4B65D4]/40'
        }`}
      >
        <AvatarRenderer
          config={player.avatar || DEFAULT_AVATAR}
          isTalking={isActive && (phase === 'RECORDING' || phase === 'PLAYBACK')}
          crop="bust"
          size={52}
        />

        {rank === 1 && (player.score || 0) > 0 && (
          <span
            className="absolute -left-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-br-lg bg-[#ADF1C6] text-[#1B103A]"
            title="Líder de la partida"
          >
            <Trophy className="h-2.5 w-2.5 stroke-[2.8]" />
          </span>
        )}
      </div>

      {/* Nombre, puntuación y estado */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <span className="truncate text-xs font-black text-white sm:text-sm">
            {player.name || 'Jugador'}
          </span>
          {isLocal && (
            <span className="shrink-0 rounded-md bg-[#6BBBF6] px-1.5 py-0.2 text-[9px] font-black uppercase text-[#1B103A]">
              Tú
            </span>
          )}
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="font-mono text-sm font-black text-[#ADF1C6]">
            <AnimatedScoreNumber value={player.score || 0} />
            <span className="ml-0.5 text-[10px] font-bold text-[#C1B3F1]">pts</span>
          </span>

          {statusText && (
            <span
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                phase === 'RECORDING' && isActive
                  ? 'bg-[#BC4AC6] text-white'
                  : phase === 'PLAYBACK' && isActive
                  ? 'bg-[#ADF1C6] text-[#1B103A]'
                  : 'bg-[#6BBBF6]/30 text-[#6BBBF6]'
              }`}
            >
              {phase === 'RECORDING' && isActive && <Mic className="h-2.5 w-2.5" />}
              {phase === 'PLAYBACK' && isActive && <Volume2 className="h-2.5 w-2.5" />}
              {phase === 'WHEEL' && isActive && <Sparkles className="h-2.5 w-2.5" />}
              {statusText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function PlayerTopHud({
  players = [],
  activePlayerId,
  localPlayerId,
  phase = 'ANNOUNCE',
  round = 1,
  totalRounds = 4,
}) {
  const maxScore = Math.max(0, ...players.map((p) => p.score || 0));

  return (
    <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#C1B3F1]/25 bg-[#1B103A]/88 px-4 py-2.5 backdrop-blur-md sm:px-6">
      {/* Indicador de Ronda y Fase */}
      <div className="flex shrink-0 items-center gap-2 rounded-2xl border-2 border-[#C1B3F1]/45 bg-[#4B65D4]/60 px-3.5 py-1.5 shadow-md">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ADF1C6] shadow-[0_0_8px_#ADF1C6]" />
        <span className="text-xs font-black uppercase tracking-wider text-white sm:text-sm">
          ROUND {round}/{totalRounds} —{' '}
          <span className="text-[#ADF1C6]">{phase}</span>
        </span>
      </div>

      {/* Tarjetas horizontales de todos los participantes */}
      <div className="flex flex-1 items-center justify-start gap-2.5 overflow-x-auto py-1 sm:justify-center">
        {players.map((player) => (
          <PlayerHudCard
            key={player.id}
            player={player}
            isActive={player.id === activePlayerId}
            isLocal={player.id === localPlayerId}
            phase={phase}
            rank={maxScore > 0 && (player.score || 0) === maxScore ? 1 : 0}
          />
        ))}
      </div>
    </header>
  );
}
