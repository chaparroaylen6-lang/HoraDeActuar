// src/components/cinema/CinemaSeats.jsx
import React from 'react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';

export function CinemaSeats({
  players,
  characters,
  activeCharacterId = null,
  isAudioActive = false,
}) {
  return (
    <div className="rounded-b-3xl border-x-8 border-b-8 border-stone-900 bg-gradient-to-b from-stone-950 via-rose-950/40 to-stone-950 px-4 pb-6 pt-5 shadow-2xl">
      <div className="mx-auto flex max-w-4xl flex-wrap items-end justify-center gap-4 sm:gap-7">
        {players.map((player) => {
          // Personajes asignados a este participante
          const playerChars = characters.filter(
            (c) => c.assignedPlayerId === player.id
          );
          const isMyTurn =
            activeCharacterId &&
            playerChars.some((c) => c.id === activeCharacterId);

          const activeCharObj = isMyTurn
            ? playerChars.find((c) => c.id === activeCharacterId)
            : playerChars[0];

          return (
            <div
              key={player.id}
              className={`relative flex flex-col items-center transition-all duration-200 ${
                isMyTurn ? '-translate-y-2 scale-105' : 'opacity-85'
              }`}
            >
              {/* Foco de luz sobre el jugador que está doblando en ese instante */}
              {isMyTurn && (
                <div
                  className="pointer-events-none absolute -top-4 h-28 w-28 rounded-full opacity-60 blur-xl"
                  style={{ backgroundColor: activeCharObj?.color || '#F59E0B' }}
                />
              )}

              {/* Etiqueta del personaje asignado */}
              <div className="z-10 mb-1 flex flex-wrap justify-center gap-1">
                {playerChars.length > 0 ? (
                  playerChars.map((ch) => (
                    <span
                      key={ch.id}
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-black text-white shadow"
                      style={{ backgroundColor: ch.color }}
                    >
                      {ch.name}
                    </span>
                  ))
                ) : (
                  <span className="rounded-full bg-stone-800 px-2.5 py-0.5 text-[10px] font-semibold text-stone-400">
                    Espectador
                  </span>
                )}
              </div>

              {/* Avatar de medio cuerpo en la butaca */}
              <div className="relative z-10">
                <AvatarRenderer
                  config={player.avatar}
                  isTalking={Boolean(isMyTurn && isAudioActive)}
                  crop="bust"
                  size={78}
                />
              </div>

              {/* Respaldo de butaca de cine roja */}
              <div
                className={`-mt-3 h-9 w-24 rounded-t-2xl border-t-2 transition-colors ${
                  isMyTurn
                    ? 'border-amber-400 bg-rose-700 shadow-[0_0_15px_rgba(244,63,94,0.6)]'
                    : 'border-rose-800/60 bg-rose-950'
                }`}
              >
                <div className="flex h-full items-center justify-center px-2">
                  <span className="truncate text-[11px] font-extrabold text-white">
                    {player.name}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}