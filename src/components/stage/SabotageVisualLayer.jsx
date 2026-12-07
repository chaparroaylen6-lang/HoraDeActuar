// src/components/stage/SabotageVisualLayer.jsx
import React from 'react';
import { Shield, Sparkles, Eye, EyeOff } from 'lucide-react';

export const SABOTAGE_META = {
  confetti_bomb: {
    icon: '🎉',
    name: 'Bombita de Confeti',
    className: 'chaos-sabotage-confetti',
    decorations: ['🎊', '✨', '🎈', '🎉'],
  },
  ghost: {
    icon: '👻',
    name: 'Fantasma Travieso',
    className: 'chaos-sabotage-ghost',
    decorations: ['👻', '💨', '🕯️'],
  },
  banana_feet: {
    icon: '🍌',
    name: 'Pies de Banana',
    className: 'chaos-sabotage-banana',
    decorations: ['🍌', '💫', '👟'],
  },
  confusion: {
    icon: '🌀',
    name: 'Hechizo de Confusión',
    className: 'chaos-sabotage-confusion',
    decorations: ['🌀', '💫', '❓'],
  },
  glasses: {
    icon: '🥸',
    name: 'Gafas Ridículas',
    className: 'chaos-sabotage-glasses',
    decorations: ['🥸', '👓', '✨'],
  },
  suspicious_gift: {
    icon: '📦',
    name: 'Regalo Sospechoso',
    className: 'chaos-sabotage-gift',
    decorations: ['📦', '🎀', '👀'],
  },
};

export function VisualEffectsToggleButton({ enabled, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black transition-all ${
        enabled
          ? 'border-[#ADF1C6]/50 bg-[#ADF1C6]/15 text-[#ADF1C6]'
          : 'border-white/20 bg-white/10 text-[#C1B3F1]'
      }`}
      title="Activar o desactivar animaciones y efectos visuales de sabotaje"
    >
      {enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      <span>Efectos: {enabled ? 'ON' : 'OFF'}</span>
    </button>
  );
}

/**
 * Insignias y overlays cómicos que envuelven la tarjeta/avatar de un jugador
 * durante la ronda siguiente a recibir un sabotaje o bonificación.
 */
export function PlayerChaosStatusBadges({
  hasShield = false,
  nextRoundBuff = null,
  groupNextRoundPts = 0,
  activeSabotage = null,
  visualEffectsEnabled = true,
}) {
  const sabMeta = activeSabotage
    ? SABOTAGE_META[activeSabotage.sabotageType] || SABOTAGE_META.confetti_bomb
    : null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {hasShield && (
        <span
          className="inline-flex items-center gap-1 rounded-full border border-purple-300/60 bg-purple-500/25 px-2 py-0.5 text-[10px] font-black text-purple-200"
          title="Escudo activo: bloqueará el próximo sabotaje"
        >
          <Shield className="h-3 w-3" /> Escudo
        </span>
      )}

      {nextRoundBuff && (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#ADF1C6]/60 bg-[#ADF1C6]/20 px-2 py-0.5 text-[10px] font-black text-[#ADF1C6]">
          <Sparkles className="h-3 w-3" />
          {nextRoundBuff.buffType === 'double_cap30'
            ? 'x2 Pts (máx +30)'
            : '+15 Pts ronda'}
        </span>
      )}

      {groupNextRoundPts > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/60 bg-sky-500/20 px-2 py-0.5 text-[10px] font-black text-sky-200">
          🍀 +{groupNextRoundPts} Pts
        </span>
      )}

      {sabMeta && (
        <span
          className="inline-flex items-center gap-1 rounded-full border border-rose-300/60 bg-rose-500/25 px-2 py-0.5 text-[10px] font-black text-rose-200"
          title={`Efecto cómico de ${sabMeta.name} (dura 1 ronda, no quita puntos)`}
        >
          <span>{sabMeta.icon}</span>
          <span>{sabMeta.name}</span>
          {visualEffectsEnabled && (
            <span className="ml-0.5">{sabMeta.decorations.join('')}</span>
          )}
        </span>
      )}
    </div>
  );
}