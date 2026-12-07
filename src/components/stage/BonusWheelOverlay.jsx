// src/components/stage/BonusWheelOverlay.jsx
import React, { useState, useEffect } from 'react';
import { Sparkles, Play } from 'lucide-react';
import '../../styles/shopAndCosmetics.css';

export const WHEEL_OUTCOMES = [
  {
    id: 'double-points',
    type: 'bonus',
    icon: '💎',
    title: '¡RONDA X2 PUNTOS!',
    description: 'Todos los puntos ganados en esta ronda valen el doble.',
    scoreMultiplier: 2,
    bonusPoints: 0,
  },
  {
    id: 'bonus-100',
    type: 'bonus',
    icon: '🪙',
    title: '¡LLUVIA DE +100 PTS!',
    description: 'Quien envíe su imitación recibe +100 puntos extra.',
    scoreMultiplier: 1,
    bonusPoints: 100,
  },
  {
    id: 'sabotage-chipmunk',
    type: 'sabotage',
    icon: '🐿️',
    title: 'SABOTAJE: VOZ DE ARDILLA',
    description: '¡Todos deben imitar el audio con voz súper aguda!',
    scoreMultiplier: 1,
    bonusPoints: 40,
  },
  {
    id: 'sabotage-opera',
    type: 'sabotage',
    icon: '🎭',
    title: 'SABOTAJE: MODO ÓPERA DRAMÁTICA',
    description: '¡Cantá o exagerá la frase como si estuvieras en un teatro!',
    scoreMultiplier: 1,
    bonusPoints: 40,
  },
  {
    id: 'sabotage-slowmo',
    type: 'sabotage',
    icon: '🐢',
    title: 'SABOTAJE: EN CÁMARA LENTA',
    description: '¡Imitá el audio hablando bien lento y grave!',
    scoreMultiplier: 1,
    bonusPoints: 40,
  },
  {
    id: 'sabotage-one-breath',
    type: 'sabotage',
    icon: '💨',
    title: 'SABOTAJE: EN UN SOLO SUSPIRO',
    description: '¡Decilo lo más rápido posible sin respirar!',
    scoreMultiplier: 1,
    bonusPoints: 50,
  },
];

export function BonusWheelOverlay({
  outcome,
  amIHost = false,
  onContinue,
}) {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!outcome) return;
    setRevealed(false);
    const idx = Math.max(
      0,
      WHEEL_OUTCOMES.findIndex((o) => o.id === outcome.id)
    );
    const sliceAngle = 360 / WHEEL_OUTCOMES.length;
    const targetRotation = 360 * 5 + (360 - idx * sliceAngle - sliceAngle / 2);

    const spinTimer = setTimeout(() => {
      setRotationDeg(targetRotation);
    }, 80);

    const revealTimer = setTimeout(() => {
      setRevealed(true);
    }, 3350);

    return () => {
      clearTimeout(spinTimer);
      clearTimeout(revealTimer);
    };
  }, [outcome]);

  if (!outcome) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090418]/90 p-4 backdrop-blur-md">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border-2 border-[#FFD166] bg-[#1B103A] p-6 text-center text-white shadow-2xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FFD166]/20 px-4 py-1 text-xs font-black text-[#FFD166]">
          <Sparkles className="h-4 w-4" />
          <span>RULETA DE LA RONDA</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="hda-wheel-pointer" />
          <div
            className="hda-wheel-disc flex items-center justify-center"
            style={{ transform: `rotate(${rotationDeg}deg)` }}
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#FFD166] bg-[#150C34] text-2xl font-black">
              🎡
            </div>
          </div>
        </div>

        {!revealed ? (
          <p className="animate-pulse text-sm font-black text-[#C1B3F1]">
            Girando la ruleta de puntos y sabotajes...
          </p>
        ) : (
          <div className="w-full space-y-3 rounded-2xl border border-white/20 bg-[#150C34] p-4">
            <div className="text-4xl">{outcome.icon}</div>
            <h3
              className={`text-lg font-black ${
                outcome.type === 'sabotage'
                  ? 'text-[#FF6B6B]'
                  : 'text-[#ADF1C6]'
              }`}
            >
              {outcome.title}
            </h3>
            <p className="text-xs text-[#C1B3F1]">{outcome.description}</p>

            {amIHost ? (
              <button
                type="button"
                onClick={onContinue}
                className="mt-2 inline-flex items-center gap-2 rounded-2xl border-2 border-white bg-[#ADF1C6] px-6 py-2.5 text-xs font-black uppercase text-[#150C34] shadow-[0_4px_0_#2F855A]"
              >
                <Play className="h-4 w-4" />
                <span>¡Empezar ronda!</span>
              </button>
            ) : (
              <p className="text-[11px] font-bold text-[#FFD166]">
                Esperando a que el anfitrión inicie la ronda...
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}