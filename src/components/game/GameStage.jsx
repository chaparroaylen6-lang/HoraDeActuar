// src/components/game/GameStage.jsx
import React from 'react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';
import { DEFAULT_AVATAR } from '../../utils/playerSession';

const PHASE_BEAM_CLASS = {
  ANNOUNCE: 'party-beam-announce',
  RECORDING: 'party-beam-recording',
  PLAYBACK: 'party-beam-playback',
  WHEEL: 'party-beam-wheel',
};

export function GameStage({
  players = [],
  activePlayerId,
  localPlayerId,
  phase = 'ANNOUNCE',
  isTalking = false,
  children,
}) {
  const beamClass = PHASE_BEAM_CLASS[phase] || PHASE_BEAM_CLASS.ANNOUNCE;
  const baseAvatarSize = players.length >= 5 ? 122 : 148;

  return (
    <main className="relative flex flex-1 flex-col items-center justify-end overflow-hidden px-4 pt-4">
      {/* Focos de iluminación ambiental superiores */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around">
        <div className={`h-80 w-64 ${beamClass}`} />
        <div className={`hidden h-80 w-72 sm:block ${beamClass}`} style={{ animationDelay: '0.9s' }} />
        <div className={`h-80 w-64 ${beamClass}`} style={{ animationDelay: '1.7s' }} />
      </div>

      {/* Superposición central opcional (Ruleta o Cuenta Regresiva gigante) */}
      {children && (
        <div className="relative z-30 my-auto flex w-full max-w-4xl flex-col items-center justify-center">
          {children}
        </div>
      )}

      {/* Elenco de personajes sobre el escenario */}
      <div
        className={`relative z-20 mx-auto flex w-full max-w-6xl flex-wrap items-end justify-center gap-3 pb-7 sm:gap-7 ${
          phase === 'WHEEL' ? 'scale-90 opacity-85 transition-all' : 'transition-all'
        }`}
      >
        {players.map((player, idx) => {
          const isFeatured = player.id === activePlayerId;
          const isLocal = player.id === localPlayerId;
          const avatarTalking = isFeatured && isTalking;

          return (
            <div
              key={player.id}
              className="relative flex flex-col items-center justify-end select-none"
            >
              {/* Foco individual extra cuando el personaje es protagonista */}
              {isFeatured && (
                <div className="pointer-events-none absolute -top-10 h-60 w-44 rounded-full bg-[#ADF1C6]/25 blur-xl" />
              )}

              {/* Etiqueta flotante del jugador */}
              <div
                className={`mb-1 flex items-center gap-1.5 rounded-full border-2 px-3 py-0.5 text-xs font-black shadow-md transition-all ${
                  isFeatured
                    ? 'scale-105 border-white bg-[#ADF1C6] text-[#1B103A]'
                    : isLocal
                    ? 'border-[#C1B3F1]/60 bg-[#6BBBF6] text-[#1B103A]'
                    : 'border-[#C1B3F1]/30 bg-[#1E1347]/85 text-white'
                }`}
              >
                <span className="max-w-[110px] truncate">{player.name || 'Jugador'}</span>
              </div>

              {/* Avatar personalizado con animación idle o destacada */}
              <div
                className={isFeatured ? 'party-avatar-featured' : 'party-avatar-idle'}
                style={{ animationDelay: `${idx * 0.35}s` }}
              >
                <AvatarRenderer
                  config={player.avatar || DEFAULT_AVATAR}
                  isTalking={avatarTalking}
                  crop="full"
                  size={isFeatured ? Math.round(baseAvatarSize * 1.1) : baseAvatarSize}
                />
              </div>

              {/* Sombra / Halo de contacto en el suelo */}
              <div
                className={`-mt-2.5 h-5 w-28 rounded-[100%] transition-all ${
                  isFeatured
                    ? 'bg-[#ADF1C6]/45 shadow-[0_0_24px_rgba(173,241,198,0.8)]'
                    : 'bg-[#1B103A]/45'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Plataforma curva del escenario 2.5D */}
      <div className="party-stage-platform pointer-events-none absolute inset-x-0 bottom-0 h-28 rounded-t-[100%] border-t-2 border-[#C1B3F1]/50" />
    </main>
  );
}
