// src/components/lobby/StagePedestal.jsx
import React, { useEffect, useState } from 'react';
import { Check, Clock, Plus } from 'lucide-react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';
import { DEFAULT_AVATAR } from '../../utils/playerSession';

function CrownIllustration() {
  return (
    <svg viewBox="0 0 28 22" className="h-4 w-5 shrink-0 drop-shadow-xs" aria-hidden="true">
      <path
        d="M3 18L1 5L8.5 11L14 2L19.5 11L27 5L25 18H3Z"
        fill="#FBBF24"
        stroke="#92400E"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="1.8" fill="#FEF3C7" />
    </svg>
  );
}

export function StagePedestal({
  player,
  isHost = false,
  isLocal = false,
  avatarSize = 148,
  idleDelay = 0,
  activeReaction = null,
}) {
  const [justReady, setJustReady] = useState(false);

  useEffect(() => {
    if (player.isReady) {
      setJustReady(true);
      const timer = setTimeout(() => setJustReady(false), 600);
      return () => clearTimeout(timer);
    }
  }, [player.isReady]);

  const isTalking = Boolean(activeReaction);

  return (
    <div className="relative flex flex-col items-center justify-end px-2 pt-10 select-none">
      {/* Haz de luz ambiental sobre el jugador */}
      <div
        className={`pointer-events-none absolute -top-8 h-64 w-44 ${
          player.isReady ? 'lobby-spotlight-ready' : 'lobby-spotlight-beam'
        }`}
      />

      {/* Burbuja de reacción rápida */}
      {activeReaction && (
        <div
          key={activeReaction.id || activeReaction.text}
          className="lobby-bubble-pop absolute -top-2 left-1/2 z-30 whitespace-nowrap rounded-2xl rounded-bl-none border-2 border-purple-900/20 bg-white px-3.5 py-1.5 text-xs font-black text-purple-950 shadow-lg"
        >
          <span className="mr-1 text-sm">{activeReaction.emoji}</span>
          {activeReaction.text}
        </div>
      )}

      {/* Etiqueta flotante con apodo y corona de anfitrión */}
      <div
        className={`relative z-20 mb-1 flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1 text-xs font-extrabold shadow-md transition-all ${
          isLocal
            ? 'border-amber-300 bg-amber-400 text-amber-950'
            : 'border-white/30 bg-indigo-950/90 text-white backdrop-blur-xs'
        }`}
      >
        {isHost && <CrownIllustration />}
        <span className="max-w-[115px] truncate">{player.name || 'Jugador'}</span>
        {isLocal && (
          <span className="rounded-full bg-amber-950/15 px-1.5 py-0.5 text-[10px] font-black uppercase">
            Tú
          </span>
        )}
      </div>

      {/* Avatar personalizado del jugador */}
      <div
        className={`relative z-10 ${justReady ? 'lobby-avatar-ready' : 'lobby-avatar-idle'}`}
        style={{ animationDelay: `${idleDelay}s` }}
      >
        <AvatarRenderer
          config={player.avatar || DEFAULT_AVATAR}
          isTalking={isTalking}
          crop="full"
          size={avatarSize}
        />
      </div>

      {/* Pedestal luminoso en el suelo del escenario */}
      <div className="relative -mt-3 flex flex-col items-center">
        <div
          className={`h-6 w-32 rounded-[100%] border-2 transition-all duration-300 ${
            player.isReady
              ? 'border-emerald-300 bg-emerald-400/35 shadow-[0_0_24px_rgba(52,211,153,0.75)]'
              : 'border-purple-300/40 bg-purple-400/20 shadow-[0_0_18px_rgba(168,85,247,0.4)]'
          }`}
        />

        {/* Píldora de estado: Listo / Esperando */}
        <div
          className={`-mt-2.5 flex items-center gap-1 rounded-full border-2 px-3 py-0.5 text-[11px] font-black uppercase tracking-wide shadow-sm transition-colors ${
            player.isReady
              ? 'border-emerald-200 bg-emerald-500 text-white'
              : 'border-indigo-300/40 bg-indigo-900/90 text-indigo-200'
          }`}
        >
          {player.isReady ? (
            <>
              <Check className="h-3 w-3 stroke-[3]" />
              ¡Listo!
            </>
          ) : (
            <>
              <Clock className="h-3 w-3" />
              Esperando
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmptyStageSlot({ onInvite, compact = false }) {
  return (
    <button
      type="button"
      onClick={onInvite}
      className="group relative flex flex-col items-center justify-end px-2 pt-10 opacity-75 transition-all hover:opacity-100 focus:outline-none"
      title="Copiar código para invitar"
    >
      <div
        className={`mb-3 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-purple-300/40 bg-white/5 text-purple-200 transition-all group-hover:scale-105 group-hover:border-amber-300 group-hover:bg-white/10 group-hover:text-amber-200 ${
          compact ? 'h-32 w-24' : 'h-40 w-28'
        }`}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors group-hover:bg-amber-400 group-hover:text-amber-950">
          <Plus className="h-5 w-5 stroke-[2.8]" />
        </div>
        <span className="mt-2 px-2 text-center text-[11px] font-extrabold leading-tight">
          Invitar jugador
        </span>
      </div>

      <div className="h-5 w-28 rounded-[100%] border border-dashed border-purple-300/35 bg-purple-500/10" />
      <span className="-mt-2 rounded-full bg-indigo-950/80 px-2.5 py-0.5 text-[10px] font-bold text-purple-300/80">
        Lugar libre
      </span>
    </button>
  );
}
