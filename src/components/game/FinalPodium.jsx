// src/components/game/FinalPodium.jsx
import React, { useEffect, useState } from 'react';
import {
  Trophy,
  RotateCcw,
  Home,
  Volume2,
  Sparkles,
  Award,
} from 'lucide-react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';
import { AudioWaveform } from './AudioWaveform';
import { DEFAULT_AVATAR } from '../../utils/playerSession';

function AnimatedCounter({ target }) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    const end = target || 0;
    if (end <= 0) {
      setVal(0);
      return;
    }
    const duration = 900;
    const startTime = performance.now();
    let rafId;

    const tick = (now) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(end * eased));
      if (p < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  return <span>{val.toLocaleString()}</span>;
}

function WinnerCrown() {
  return (
    <svg viewBox="0 0 44 32" className="h-9 w-11 drop-shadow-md" aria-hidden="true">
      <path
        d="M4 27L2 8L13 16L22 3L31 16L42 8L40 27H4Z"
        fill="#ADF1C6"
        stroke="#1B103A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="20" r="2.8" fill="#8B40F2" />
      <circle cx="11" cy="21" r="2" fill="#BC4AC6" />
      <circle cx="33" cy="21" r="2" fill="#6BBBF6" />
    </svg>
  );
}

const PODIUM_SLOTS = [
  {
    rank: 2,
    heightClass: 'h-32 sm:h-36',
    bgStyle: 'bg-gradient-to-b from-[#6BBBF6] to-[#4B65D4]',
    borderClass: 'border-[#6BBBF6]',
    badgeBg: 'bg-[#6BBBF6] text-[#1B103A]',
    avatarSize: 132,
  },
  {
    rank: 1,
    heightClass: 'h-44 sm:h-52',
    bgStyle: 'bg-gradient-to-b from-[#ADF1C6] via-[#8B40F2] to-[#BC4AC6]',
    borderClass: 'border-[#ADF1C6]',
    badgeBg: 'bg-[#ADF1C6] text-[#1B103A]',
    avatarSize: 158,
  },
  {
    rank: 3,
    heightClass: 'h-24 sm:h-28',
    bgStyle: 'bg-gradient-to-b from-[#C1B3F1] to-[#8B40F2]',
    borderClass: 'border-[#C1B3F1]',
    badgeBg: 'bg-[#C1B3F1] text-[#1B103A]',
    avatarSize: 120,
  },
];

export function FinalPodium({
  players = [],
  localPlayerId,
  isHost = true,
  bestClip = null, // Opcional: { playerName, soundTitle, isPlaying }
  onPlayBestClip,
  onPlayAgain,
  onBackToHome,
}) {
  const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
  const topByRank = {
    1: sorted[0] || null,
    2: sorted[1] || null,
    3: sorted[2] || null,
  };
  const restPlayers = sorted.slice(3);

  return (
    <div className="arcade-pastel-bg relative flex min-h-screen w-full flex-col justify-between overflow-hidden text-white">
      {/* Haces de luz superiores */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
        <div className="h-96 w-[520px] bg-gradient-to-b from-[#ADF1C6]/30 via-[#BC4AC6]/10 to-transparent blur-2xl" />
      </div>

      {/* Encabezado de Victoria */}
      <header className="relative z-20 flex flex-col items-center px-4 pt-6 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#ADF1C6] bg-[#1E1347]/80 px-4 py-1 text-xs font-black uppercase tracking-widest text-[#ADF1C6] shadow-lg">
          <Trophy className="h-4 w-4" />
          Resultados Finales
        </div>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white drop-shadow-md sm:text-4xl">
          {topByRank[1]
            ? `¡${topByRank[1].name} gana el show!`
            : '¡Gran partida!'}
        </h1>
      </header>

      {/* Escenario con Podio Top 3 */}
      <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-end px-4 pt-4">
        <div className="flex w-full max-w-3xl items-end justify-center gap-2 sm:gap-5">
          {PODIUM_SLOTS.map((slot) => {
            const player = topByRank[slot.rank];
            if (!player) return null;
            const isLocal = player.id === localPlayerId;

            return (
              <div
                key={player.id}
                className="flex flex-1 max-w-[230px] flex-col items-center select-none"
              >
                {/* Corona solo para el 1er lugar */}
                {slot.rank === 1 && (
                  <div className="mb-1 animate-bounce">
                    <WinnerCrown />
                  </div>
                )}

                {/* Tarjeta con apodo y puntaje */}
                <div
                  className={`mb-1 flex flex-col items-center rounded-2xl border-2 px-3 py-1 text-center shadow-lg ${
                    slot.rank === 1
                      ? 'border-[#ADF1C6] bg-[#1E1347]/95'
                      : 'border-[#C1B3F1]/50 bg-[#1E1347]/85'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="max-w-[115px] truncate text-xs font-black text-white sm:text-sm">
                      {player.name}
                    </span>
                    {isLocal && (
                      <span className="rounded bg-[#ADF1C6] px-1 text-[9px] font-black uppercase text-[#1B103A]">
                        Tú
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-sm font-black text-[#ADF1C6] sm:text-base">
                    <AnimatedCounter target={player.score || 0} /> pts
                  </span>
                </div>

                {/* Avatar personalizado */}
                <div
                  className={
                    slot.rank === 1 ? 'party-avatar-featured' : 'party-avatar-idle'
                  }
                >
                  <AvatarRenderer
                    config={player.avatar || DEFAULT_AVATAR}
                    isTalking={slot.rank === 1}
                    crop="full"
                    size={slot.avatarSize}
                  />
                </div>

                {/* Bloque 3D del Podio */}
                <div
                  className={`-mt-2 flex w-full flex-col items-center justify-start rounded-t-3xl border-x-3 border-t-3 pt-3 shadow-2xl ${slot.heightClass} ${slot.bgStyle} ${slot.borderClass}`}
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-lg font-black shadow-md ${slot.badgeBg}`}
                  >
                    #{slot.rank}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Resto de jugadores (4to lugar en adelante) */}
        {restPlayers.length > 0 && (
          <div className="relative z-30 mt-3 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#C1B3F1]/40 bg-[#1E1347]/85 px-4 py-2 backdrop-blur-xs">
            {restPlayers.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1 text-xs font-bold"
              >
                <span className="font-black text-[#C1B3F1]">#{idx + 4}</span>
                <AvatarRenderer
                  config={p.avatar || DEFAULT_AVATAR}
                  crop="bust"
                  size={28}
                />
                <span>{p.name}</span>
                <span className="font-mono font-black text-[#6BBBF6]">
                  {p.score || 0} pts
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="arcade-stage-floor pointer-events-none absolute inset-x-0 bottom-0 h-14 rounded-t-[100%]" />
      </main>

      {/* Consola Inferior: Mejor Imitación + Botones de Acción */}
      <footer className="relative z-30 border-t border-[#C1B3F1]/30 bg-[#1A1040]/95 px-4 py-4 backdrop-blur-md sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 md:flex-row">
          {/* Clip destacado opcional */}
          {bestClip ? (
            <div className="flex items-center gap-3 rounded-2xl border-2 border-[#6BBBF6]/50 bg-[#4B65D4]/30 px-4 py-2">
              <Award className="h-6 w-6 shrink-0 text-[#ADF1C6]" />
              <div className="text-left">
                <span className="block text-[10px] font-black uppercase tracking-wider text-[#ADF1C6]">
                  Mejor Imitación • {bestClip.playerName}
                </span>
                <span className="text-xs font-extrabold text-white">
                  {bestClip.soundTitle}
                </span>
              </div>
              <AudioWaveform
                level={bestClip.isPlaying ? 75 : 14}
                isActive={Boolean(bestClip.isPlaying)}
                color="mintie"
                height={30}
              />
              {onPlayBestClip && (
                <button
                  type="button"
                  onClick={onPlayBestClip}
                  className="btn-game-3d flex items-center gap-1 rounded-xl bg-[#6BBBF6] px-3 py-1.5 text-xs font-black text-[#1B103A]"
                >
                  <Volume2 className="h-4 w-4" />
                  Oír
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#C1B3F1]">
              <Sparkles className="h-4 w-4 text-[#ADF1C6]" />
              <span>¡Gracias por participar en el escenario!</span>
            </div>
          )}

          {/* Botones de Jugar de Nuevo e Inicio */}
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="btn-game-3d flex items-center justify-center gap-2 rounded-2xl border-2 border-[#C1B3F1]/60 bg-[#4B65D4] px-5 py-3 text-sm font-black uppercase text-white shadow-[0_4px_0_#283780]"
              >
                <Home className="h-4 w-4" />
                Inicio
              </button>
            )}

            {onPlayAgain && (
              <button
                type="button"
                onClick={onPlayAgain}
                className="btn-game-3d flex items-center justify-center gap-2 rounded-2xl border-2 border-white bg-[#ADF1C6] px-6 py-3 text-sm font-black uppercase tracking-wide text-[#1B103A] shadow-[0_4px_0_#3A9D68]"
              >
                <RotateCcw className="h-4 w-4 stroke-[2.8]" />
                {isHost ? 'Jugar de Nuevo' : 'Volver a la Sala'}
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
