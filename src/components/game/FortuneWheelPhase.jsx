// src/components/game/FortuneWheelPhase.jsx
import React, { useEffect, useState } from 'react';
import { Sparkles, RotateCw, Zap, Gift, Shield, Trophy } from 'lucide-react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';
import { DEFAULT_AVATAR } from '../../utils/playerSession';

const DEFAULT_SEGMENTS = [
  { id: 'x2', label: 'Puntos x2', color: '#8B40F2', textColor: '#FFFFFF', icon: 'zap' },
  { id: 'bonus150', label: '+150 Bonus', color: '#ADF1C6', textColor: '#1B103A', icon: 'gift' },
  { id: 'steal', label: 'Robar 100', color: '#BC4AC6', textColor: '#FFFFFF', icon: 'trophy' },
  { id: 'shield', label: 'Escudo', color: '#6BBBF6', textColor: '#1B103A', icon: 'shield' },
  { id: 'bonus250', label: '+250 Mega', color: '#4B65D4', textColor: '#FFFFFF', icon: 'sparkles' },
  { id: 'mystery', label: 'Sorpresa', color: '#C1B3F1', textColor: '#1B103A', icon: 'gift' },
];

function SegmentIcon({ type }) {
  switch (type) {
    case 'zap':
      return <Zap className="h-5 w-5 text-[#ADF1C6] drop-shadow-xs" />;
    case 'shield':
      return <Shield className="h-5 w-5 text-[#6BBBF6] drop-shadow-xs" />;
    case 'trophy':
      return <Trophy className="h-5 w-5 text-[#ADF1C6] drop-shadow-xs" />;
    case 'sparkles':
      return <Sparkles className="h-5 w-5 text-[#C1B3F1] drop-shadow-xs" />;
    default:
      return <Gift className="h-5 w-5 text-[#ADF1C6] drop-shadow-xs" />;
  }
}

export function FortuneWheelPhase({
  segments = DEFAULT_SEGMENTS,
  targetIndex = 0,
  isSpinning = false,
  result = null,
  requiresTargetPlayer = false,
  players = [],
  localPlayerId,
  activePlayerId,
  onSpinWheel,
  onSelectTarget,
}) {
  const items = segments && segments.length > 0 ? segments : DEFAULT_SEGMENTS;
  const sliceAngle = 360 / items.length;
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!isSpinning) return;
    const safeIndex = ((targetIndex % items.length) + items.length) % items.length;
    const stopAngle = 360 - (safeIndex * sliceAngle + sliceAngle / 2);
    const totalSpin = 360 * 5 + stopAngle;
    setRotation((prev) => prev - (prev % 360) + totalSpin);
  }, [isSpinning, targetIndex, items.length, sliceAngle]);

  const canSpin = !localPlayerId || !activePlayerId || localPlayerId === activePlayerId;
  const selectablePlayers = players.filter((p) => p.id !== activePlayerId);

  return (
    <div className="party-panel-enter flex flex-col items-center justify-center gap-4 px-2 py-2">
      {/* Ruleta Principal */}
      <div className="relative flex items-center justify-center">
        {/* Puntero superior fijo */}
        <div className="absolute -top-4 z-30 flex flex-col items-center drop-shadow-lg">
          <div className="h-0 w-0 border-x-[14px] border-t-[24px] border-x-transparent border-t-[#ADF1C6]" />
        </div>

        {/* Aro luminoso exterior */}
        <div className="relative flex h-64 w-64 items-center justify-center rounded-full border-8 border-[#C1B3F1] bg-[#1E1347] p-1.5 shadow-[0_0_45px_rgba(173,241,198,0.55)] sm:h-76 sm:w-76">
          <div
            className="relative h-full w-full overflow-hidden rounded-full"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning
                ? 'transform 3.6s cubic-bezier(0.15, 0.88, 0.22, 1)'
                : 'none',
            }}
          >
            <svg viewBox="0 0 200 200" className="h-full w-full">
              {items.map((seg, i) => {
                const startDeg = i * sliceAngle - 90;
                const endDeg = startDeg + sliceAngle;
                const startRad = (Math.PI / 180) * startDeg;
                const endRad = (Math.PI / 180) * endDeg;

                const x1 = 100 + 100 * Math.cos(startRad);
                const y1 = 100 + 100 * Math.sin(startRad);
                const x2 = 100 + 100 * Math.cos(endRad);
                const y2 = 100 + 100 * Math.sin(endRad);

                const largeArc = sliceAngle > 180 ? 1 : 0;
                const pathData = `M 100 100 L ${x1} ${y1} A 100 100 0 ${largeArc} 1 ${x2} ${y2} Z`;

                const midDeg = startDeg + sliceAngle / 2;
                const midRad = (Math.PI / 180) * midDeg;
                const textX = 100 + 62 * Math.cos(midRad);
                const textY = 100 + 62 * Math.sin(midRad);

                return (
                  <g key={seg.id || i}>
                    <path
                      d={pathData}
                      fill={seg.color || '#8B40F2'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <g
                      transform={`translate(${textX}, ${textY}) rotate(${midDeg + 90})`}
                    >
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fill={seg.textColor || '#FFFFFF'}
                        fontSize="9.5"
                        fontWeight="900"
                      >
                        {seg.label}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Botón central de giro */}
          <button
            type="button"
            disabled={isSpinning || Boolean(result) || !canSpin}
            onClick={onSpinWheel}
            className="party-btn-3d absolute z-20 flex h-20 w-20 flex-col items-center justify-center rounded-full border-4 border-white bg-[#ADF1C6] text-[#1B103A] shadow-xl disabled:opacity-75"
          >
            <RotateCw className={`h-6 w-6 stroke-[2.8] ${isSpinning ? 'animate-spin' : ''}`} />
            <span className="mt-0.5 text-[11px] font-black uppercase">
              {isSpinning ? 'Girando' : 'Girar'}
            </span>
          </button>
        </div>
      </div>

      {/* Resultado obtenido */}
      {result && (
        <div className="party-countdown-pop flex flex-col items-center rounded-3xl border-4 border-[#ADF1C6] bg-[#1E1347]/95 px-6 py-3 text-center shadow-2xl">
          <div className="flex items-center gap-2 text-[#ADF1C6]">
            <SegmentIcon type={result.icon} />
            <span className="text-xs font-black uppercase tracking-widest">
              ¡Resultado de la ruleta!
            </span>
          </div>
          <p className="mt-0.5 text-xl font-black text-white sm:text-2xl">
            {result.label}
          </p>
          {result.description && (
            <p className="mt-1 text-xs font-semibold text-[#C1B3F1]">
              {result.description}
            </p>
          )}
        </div>
      )}

      {/* Selección de jugador objetivo si el premio lo requiere */}
      {result && requiresTargetPlayer && selectablePlayers.length > 0 && (
        <div className="party-panel-enter rounded-3xl border-2 border-[#BC4AC6] bg-[#1E1347]/92 p-3.5 text-center shadow-xl">
          <p className="mb-2.5 text-xs font-black uppercase tracking-wider text-[#C1B3F1]">
            Elige a qué jugador aplicar el efecto:
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            {selectablePlayers.map((target) => (
              <button
                key={target.id}
                type="button"
                onClick={() => onSelectTarget?.(target.id)}
                className="party-btn-3d flex items-center gap-2 rounded-2xl border-2 border-[#C1B3F1]/40 bg-[#4B65D4]/50 px-3 py-1.5 text-xs font-black text-white hover:border-[#ADF1C6] hover:bg-[#8B40F2]"
              >
                <AvatarRenderer
                  config={target.avatar || DEFAULT_AVATAR}
                  crop="bust"
                  size={36}
                />
                <span>{target.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
