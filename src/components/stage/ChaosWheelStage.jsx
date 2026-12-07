// src/components/stage/ChaosWheelStage.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Sparkles,
  Clock,
  Shield,
  Zap,
  Eye,
  EyeOff,
  ArrowRight,
  Trophy,
  CheckCircle2,
  Coins,
} from 'lucide-react';
import { getEconomyState } from '../../utils/economyStore';
import { SABOTAGE_META } from './SabotageVisualLayer';

const SPIN_DURATION_MS = 3800;
const TURN_TIME_LIMIT_SEC = 15;

export const CHAOS_WHEEL_SEGMENTS = [
  {
    id: 'lucky_day',
    label: 'Día de Suerte',
    shortLabel: '+25 Grupal',
    icon: '☀️',
    color: '#FBBF24',
    type: 'group_bonus',
    value: 25,
    description: '¡Energía solar! Todos los jugadores reciben +25 pts en la próxima ronda.',
  },
  {
    id: 'double_cap30',
    label: 'Impulso x2',
    shortLabel: 'x2 (máx +30)',
    icon: '⚡',
    color: '#FB923C',
    type: 'buff_double',
    description: 'Duplica tus puntos de la próxima ronda (hasta +30 pts extra).',
  },
  {
    id: 'shield_guard',
    label: 'Escudo Estelar',
    shortLabel: 'Escudo',
    icon: '🛡️',
    color: '#F472B6',
    type: 'shield',
    description: 'Te protege automáticamente del próximo sabotaje que intenten lanzarte.',
  },
  {
    id: 'instant_35',
    label: 'Lluvia de Puntos',
    shortLabel: '+35 pts',
    icon: '💎',
    color: '#2DD4BF',
    type: 'instant_points',
    value: 35,
    description: '¡Premio directo! Sumás +35 puntos al instante a tu marcador.',
  },
  {
    id: 'next_15',
    label: 'Trébol de Fortuna',
    shortLabel: '+15 Próx.',
    icon: '🍀',
    color: '#4ADE80',
    type: 'buff_next15',
    description: 'Arrancás la próxima ronda con +15 puntos asegurados.',
  },
  {
    id: 'sabotage_mirror',
    label: 'Mundo al Revés',
    shortLabel: 'Sabotaje',
    icon: '🌀',
    color: '#38BDF8',
    type: 'sabotage',
    sabotageKey: 'mirror',
    description: 'Sabotaje visual: invierte o distorsiona la tarjeta de un rival en la siguiente ronda.',
  },
  {
    id: 'coin_jackpot',
    label: 'Cofre de Monedas',
    shortLabel: '+30 Monedas',
    icon: '🪙',
    color: '#F59E0B',
    type: 'coins',
    value: 30,
    description: '¡Botín para La Tiendita! Ganás +30 monedas para comprar ropa y mascotas.',
  },
  {
    id: 'sabotage_shake',
    label: 'Terremoto Vocal',
    shortLabel: 'Sabotaje',
    icon: '🔥',
    color: '#A855F7',
    type: 'sabotage',
    sabotageKey: 'shake',
    description: 'Sabotaje visual: hace vibrar la tarjeta de un rival en la próxima ronda.',
  },
  {
    id: 'instant_20',
    label: 'Estrella Fugaz',
    shortLabel: '+20 pts',
    icon: '⭐',
    color: '#818CF8',
    type: 'instant_points',
    value: 20,
    description: '¡Buen tiro! Sumás +20 puntos instantáneos a tu total.',
  },
  {
    id: 'sabotage_blur',
    label: 'Niebla Misteriosa',
    shortLabel: 'Sabotaje',
    icon: '🌫️',
    color: '#F87171',
    type: 'sabotage',
    sabotageKey: 'blur',
    description: 'Sabotaje visual: nubla levemente la tarjeta de un rival en la siguiente ronda.',
  },
  {
    id: 'chaos_gift',
    label: 'Regalo Sorpresa',
    shortLabel: '+25 pts',
    icon: '🎁',
    color: '#34D399',
    type: 'instant_points',
    value: 25,
    description: '¡Caja sorpresa abierta! Ganás +25 puntos directos.',
  },
  {
    id: 'star_boost',
    label: 'Aplauso del Público',
    shortLabel: '+15 pts',
    icon: '👏',
    color: '#60A5FA',
    type: 'instant_points',
    value: 15,
    description: 'El público te ovaciona y te regala +15 puntos.',
  },
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeWheelSlice(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

function playWheelTickSound(audioCtxRef, pitch = 520) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.045);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
  } catch {
    // Ignorar si el navegador bloquea audio sin interacción previa
  }
}

function playWheelWinFanfare(audioCtxRef) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startAt = ctx.currentTime + idx * 0.08;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.14, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.3);
    });
  } catch {
    // Ignorar
  }
}

export function ChaosWheelStage({
  roundIndex = 0,
  totalRounds = 4,
  players = [],
  localPlayerId,
  amIHost = false,
  totalScores = {},
  onUpdateTotalScores,
  shields = {},
  onUpdateShields,
  nextRoundBuffs = {},
  onUpdateNextRoundBuffs,
  groupNextRoundPoints = 0,
  onUpdateGroupNextRoundPoints,
  activeSabotages = {},
  onUpdateActiveSabotages,
  lastSabotageTargetByAttacker = {},
  lastGlobalSabotageTarget = null,
  onUpdateSabotageHistory,
  visualEffectsEnabled = true,
  onToggleVisualEffects,
  broadcastEvent,
  lastEvent,
  onAdvanceAfterWheel,
}) {
  const safePlayers = useMemo(
    () =>
      players.length > 0
        ? players
        : [{ id: localPlayerId || 'local', name: 'Jugador' }],
    [players, localPlayerId]
  );

  const [turnIndex, setTurnIndex] = useState(0);
  // 'READY' | 'SPINNING' | 'SELECT_TARGET' | 'RESULT'
  const [turnPhase, setTurnPhase] = useState('READY');
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(TURN_TIME_LIMIT_SEC);

  const [rotation, setRotation] = useState(0);
  const [winningIndex, setWinningIndex] = useState(null);
  const [activeOutcome, setActiveOutcome] = useState(null);
  const [resultSummaryText, setResultSummaryText] = useState('');
  const [completedResultsByPlayer, setCompletedResultsByPlayer] = useState({});
  const [coinsBalance, setCoinsBalance] = useState(() => {
    try {
      return getEconomyState()?.coins ?? 85;
    } catch {
      return 85;
    }
  });

  const audioCtxRef = useRef(null);
  const spinTimeoutRef = useRef(null);
  const tickIntervalRef = useRef(null);
  const nextTurnTimeoutRef = useRef(null);
  const processedEventRef = useRef(null);
  const rotationRef = useRef(0);
  rotationRef.current = rotation;

  const activePlayer = safePlayers[turnIndex] || safePlayers[0];
  const isMyTurn = activePlayer?.id === localPlayerId;
  const completedCount = Object.keys(completedResultsByPlayer).length;
  const allSpinsDone = completedCount >= safePlayers.length;

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
      if (nextTurnTimeoutRef.current) clearTimeout(nextTurnTimeoutRef.current);
    };
  }, []);

  const creditLocalCoins = useCallback((amount) => {
    try {
      const raw = localStorage.getItem('hda_economy_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        const nextCoins = (Number(parsed.coins) || 0) + amount;
        parsed.coins = nextCoins;
        localStorage.setItem('hda_economy_v1', JSON.stringify(parsed));
        setCoinsBalance(nextCoins);
        return;
      }
    } catch {
      // Fallback visual
    }
    setCoinsBalance((prev) => prev + amount);
  }, []);

  const finalizeOutcomeEffect = useCallback(
    (spinnerPlayer, segment, chosenTargetId = null) => {
      if (!spinnerPlayer || !segment) return;

      let summary = segment.description;

      if (segment.type === 'instant_points') {
        const pts = segment.value || 20;
        onUpdateTotalScores?.((prev) => ({
          ...prev,
          [spinnerPlayer.id]: (prev[spinnerPlayer.id] || 0) + pts,
        }));
        summary = `¡${spinnerPlayer.name} ganó +${pts} puntos instantáneos!`;
      } else if (segment.type === 'group_bonus') {
        const pts = segment.value || 25;
        onUpdateGroupNextRoundPoints?.((prev) => prev + pts);
        summary = `¡Todos los jugadores recibirán +${pts} pts en la próxima ronda!`;
      } else if (segment.type === 'shield') {
        onUpdateShields?.((prev) => ({
          ...prev,
          [spinnerPlayer.id]: true,
        }));
        summary = `🛡️ ${spinnerPlayer.name} activó un Escudo Estelar contra sabotajes.`;
      } else if (segment.type === 'buff_double') {
        onUpdateNextRoundBuffs?.((prev) => ({
          ...prev,
          [spinnerPlayer.id]: {
            buffType: 'double_cap30',
            label: 'x2 (máx +30)',
          },
        }));
        summary = `⚡ ${spinnerPlayer.name} duplicará sus puntos en la próxima ronda (hasta +30 pts).`;
      } else if (segment.type === 'buff_next15') {
        onUpdateNextRoundBuffs?.((prev) => ({
          ...prev,
          [spinnerPlayer.id]: {
            buffType: 'next_15',
            label: '+15 pts',
          },
        }));
        summary = `🍀 ${spinnerPlayer.name} empezará la próxima ronda con +15 pts extra.`;
      } else if (segment.type === 'coins') {
        const gained = segment.value || 30;
        if (spinnerPlayer.id === localPlayerId) {
          creditLocalCoins(gained);
        }
        summary = `🪙 ¡${spinnerPlayer.name} ganó +${gained} monedas para La Tiendita!`;
      } else if (segment.type === 'sabotage') {
        const rivals = safePlayers.filter((p) => p.id !== spinnerPlayer.id);
        if (rivals.length === 0) {
          // Si está jugando solo, convertimos el sabotaje en puntos bonus
          onUpdateTotalScores?.((prev) => ({
            ...prev,
            [spinnerPlayer.id]: (prev[spinnerPlayer.id] || 0) + 20,
          }));
          summary = `😈 No hay rivales en la sala: ¡el sabotaje se convirtió en +20 pts de caos para ${spinnerPlayer.name}!`;
        } else {
          const target =
            rivals.find((r) => r.id === chosenTargetId) || rivals[0];
          if (shields[target.id]) {
            onUpdateShields?.((prev) => {
              const next = { ...prev };
              delete next[target.id];
              return next;
            });
            summary = `🛡️ ¡${target.name} tenía un Escudo Estelar y bloqueó el sabotaje de ${spinnerPlayer.name}!`;
          } else {
            const availableKeys = Object.keys(SABOTAGE_META || {});
            const resolvedSabotageType = availableKeys.includes(
              segment.sabotageKey
            )
              ? segment.sabotageKey
              : availableKeys[0] || 'mirror';

            onUpdateActiveSabotages?.((prev) => ({
              ...prev,
              [target.id]: {
                sabotageType: resolvedSabotageType,
                attackerId: spinnerPlayer.id,
                attackerName: spinnerPlayer.name,
              },
            }));
            onUpdateSabotageHistory?.(spinnerPlayer.id, target.id);
            summary = `😈 ¡${spinnerPlayer.name} lanzó "${segment.label}" sobre ${target.name} para la próxima ronda!`;
          }
        }
      }

      setResultSummaryText(summary);
      setCompletedResultsByPlayer((prev) => ({
        ...prev,
        [spinnerPlayer.id]: {
          icon: segment.icon,
          label: segment.shortLabel || segment.label,
          summary,
        },
      }));
      setTurnPhase('RESULT');

      // Si todavía quedan jugadores por girar, avanzar al siguiente turno tras 3.8s
      if (turnIndex + 1 < safePlayers.length) {
        if (nextTurnTimeoutRef.current) clearTimeout(nextTurnTimeoutRef.current);
        nextTurnTimeoutRef.current = setTimeout(() => {
          setTurnIndex((prev) => Math.min(safePlayers.length - 1, prev + 1));
          setTurnPhase('READY');
          setTurnSecondsLeft(TURN_TIME_LIMIT_SEC);
          setWinningIndex(null);
          setActiveOutcome(null);
          setResultSummaryText('');
        }, 3800);
      }
    },
    [
      safePlayers,
      localPlayerId,
      shields,
      turnIndex,
      creditLocalCoins,
      onUpdateTotalScores,
      onUpdateGroupNextRoundPoints,
      onUpdateShields,
      onUpdateNextRoundBuffs,
      onUpdateActiveSabotages,
      onUpdateSabotageHistory,
    ]
  );

  const executeWheelAnimation = useCallback(
    (selectedIdx, targetRotation, spinnerPlayer) => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);

      const segment = CHAOS_WHEEL_SEGMENTS[selectedIdx];
      setTurnPhase('SPINNING');
      setWinningIndex(selectedIdx);
      setActiveOutcome(segment);
      setResultSummaryText('');
      setRotation(targetRotation);

      // Sonido de tic-tac desacelerando mientras gira
      let tickCount = 0;
      playWheelTickSound(audioCtxRef, 600);
      tickIntervalRef.current = setInterval(() => {
        tickCount += 1;
        if (tickCount > 24) {
          clearInterval(tickIntervalRef.current);
          return;
        }
        playWheelTickSound(audioCtxRef, 620 - tickCount * 10);
      }, 145);

      spinTimeoutRef.current = setTimeout(() => {
        if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
        playWheelWinFanfare(audioCtxRef);

        const rivals = safePlayers.filter((p) => p.id !== spinnerPlayer.id);
        if (segment.type === 'sabotage' && rivals.length > 1) {
          setTurnPhase('SELECT_TARGET');
        } else {
          finalizeOutcomeEffect(spinnerPlayer, segment, rivals[0]?.id || null);
        }
      }, SPIN_DURATION_MS + 80);
    },
    [safePlayers, finalizeOutcomeEffect]
  );

  const handleSpinClick = useCallback(() => {
    if (turnPhase !== 'READY' || !activePlayer) return;

    const count = CHAOS_WHEEL_SEGMENTS.length;
    const sliceAngle = 360 / count;
    const chosenIdx = Math.floor(Math.random() * count);

    // Cada gajo i está centrado en (i * sliceAngle) respecto al puntero superior (0°)
    const targetMod = (360 - ((chosenIdx * sliceAngle) % 360)) % 360;
    const currentMod = ((rotationRef.current % 360) + 360) % 360;
    let delta = targetMod - currentMod;
    if (delta <= 0) delta += 360;

    // Pequeña variación natural dentro del gajo (±6°) sin tocar bordes
    const jitter = Math.floor(Math.random() * 11) - 5;
    const nextRotation = rotationRef.current + 5 * 360 + delta + jitter;

    executeWheelAnimation(chosenIdx, nextRotation, activePlayer);

    broadcastEvent?.('CHAOS_WHEEL_SPIN', {
      roundIndex,
      turnIndex,
      playerId: activePlayer.id,
      chosenIdx,
      nextRotation,
    });
  }, [
    turnPhase,
    activePlayer,
    roundIndex,
    turnIndex,
    executeWheelAnimation,
    broadcastEvent,
  ]);

  const handleChooseSabotageTarget = (targetId) => {
    if (turnPhase !== 'SELECT_TARGET' || !activeOutcome || !activePlayer) return;
    finalizeOutcomeEffect(activePlayer, activeOutcome, targetId);
    broadcastEvent?.('CHAOS_WHEEL_SABOTAGE_TARGET', {
      roundIndex,
      turnIndex,
      attackerId: activePlayer.id,
      chosenIdx: winningIndex,
      targetId,
    });
  };

  // Sincronización en tiempo real para invitados
  useEffect(() => {
    if (!lastEvent || processedEventRef.current === lastEvent.receivedAt) return;
    processedEventRef.current = lastEvent.receivedAt;

    const { type, data } = lastEvent;

    if (
      type === 'CHAOS_WHEEL_SPIN' &&
      data &&
      data.roundIndex === roundIndex &&
      data.playerId !== localPlayerId
    ) {
      const spinner =
        safePlayers.find((p) => p.id === data.playerId) || activePlayer;
      if (typeof data.turnIndex === 'number') setTurnIndex(data.turnIndex);
      executeWheelAnimation(data.chosenIdx, data.nextRotation, spinner);
    }

    if (
      type === 'CHAOS_WHEEL_SABOTAGE_TARGET' &&
      data &&
      data.roundIndex === roundIndex &&
      data.attackerId !== localPlayerId
    ) {
      const spinner =
        safePlayers.find((p) => p.id === data.attackerId) || activePlayer;
      const seg = CHAOS_WHEEL_SEGMENTS[data.chosenIdx];
      if (seg) {
        finalizeOutcomeEffect(spinner, seg, data.targetId);
      }
    }
  }, [
    lastEvent,
    roundIndex,
    localPlayerId,
    safePlayers,
    activePlayer,
    executeWheelAnimation,
    finalizeOutcomeEffect,
  ]);

  // Temporizador SOLO mientras el jugador todavía no apretó Girar ('READY')
  useEffect(() => {
    if (turnPhase !== 'READY' || allSpinsDone) return;

    const timer = setInterval(() => {
      setTurnSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (isMyTurn || amIHost) {
            handleSpinClick();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [turnPhase, allSpinsDone, isMyTurn, amIHost, handleSpinClick]);

  const sliceAngle = 360 / CHAOS_WHEEL_SEGMENTS.length;

  return (
    <main className="mimic-main-container mimic-fade-in">
      {/* Encabezado superior */}
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
            🎡 RULETA DEL CAOS · POST-RONDA {roundIndex + 1}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-400/40 bg-yellow-500/15 px-3 py-1 text-xs font-extrabold text-yellow-200">
            <Coins className="h-3.5 w-3.5 text-yellow-300" />
            <span>{coinsBalance}</span>
          </span>

          <button
            type="button"
            onClick={onToggleVisualEffects}
            className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/20 px-3 py-1 text-xs font-bold text-purple-100 hover:bg-purple-500/30"
          >
            {visualEffectsEnabled ? (
              <>
                <Eye className="h-3.5 w-3.5 text-emerald-300" />
                <span>Efectos: ON</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 text-rose-300" />
                <span>Efectos: OFF</span>
              </>
            )}
          </button>
        </div>

        <h1 className="text-3xl font-black tracking-tight text-[#FFD166] drop-shadow sm:text-4xl">
          🎡 ¡Girá la Ruleta del Caos!
        </h1>
        <p className="text-sm text-[#D8CEFF]">
          Progreso de la sala:{' '}
          <strong className="text-white">
            {completedCount} de {safePlayers.length}
          </strong>{' '}
          giros completados
        </p>
      </div>

      {/* Grilla principal: Ruleta a la izquierda, Participantes a la derecha */}
      <div className="mt-4 grid w-full max-w-5xl grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Columna izquierda: Ruleta + Botón + Tarjeta de Resultado */}
        <section className="flex flex-col items-center justify-between rounded-3xl border-2 border-[#6B54C6]/60 bg-[#1B1142]/90 p-5 shadow-2xl lg:col-span-7">
          <div className="mb-3 flex w-full items-center justify-between">
            <span className="text-xs font-black tracking-wider text-amber-300 uppercase">
              {allSpinsDone
                ? '✅ TODOS LOS GIROS COMPLETADOS'
                : `TURNO ACTUAL: ${activePlayer?.name || 'JUGADOR'}`}
            </span>

            {turnPhase === 'READY' && !allSpinsDone && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white">
                <Clock className="h-3.5 w-3.5 text-amber-300" />
                <span>{turnSecondsLeft}s</span>
              </span>
            )}
          </div>

          {/* Contenedor SVG de la Ruleta */}
          <div className="relative my-2 flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
            {/* Puntero dorado fijo arriba (12 en punto) */}
            <div
              className="pointer-events-none absolute -top-2 z-20 flex flex-col items-center drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
              aria-hidden="true"
            >
              <div className="h-0 w-0 border-x-[15px] border-t-[26px] border-x-transparent border-t-[#FACC15]" />
            </div>

            {/* Disco giratorio */}
            <div
              className="h-full w-full rounded-full shadow-[0_0_35px_rgba(250,204,21,0.28)]"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition:
                  turnPhase === 'SPINNING'
                    ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.12, 0.85, 0.22, 1)`
                    : 'none',
                willChange: 'transform',
              }}
            >
              <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible">
                {/* Aro exterior dorado */}
                <circle
                  cx="150"
                  cy="150"
                  r="146"
                  fill="#150C34"
                  stroke="#FACC15"
                  strokeWidth="6"
                />

                {CHAOS_WHEEL_SEGMENTS.map((seg, idx) => {
                  const startAngle = idx * sliceAngle - sliceAngle / 2;
                  const endAngle = startAngle + sliceAngle;
                  const midAngle = idx * sliceAngle;
                  const iconPos = polarToCartesian(150, 150, 96, midAngle);
                  const isWinner =
                    turnPhase === 'RESULT' && winningIndex === idx;

                  return (
                    <g key={seg.id}>
                      <path
                        d={describeWheelSlice(150, 150, 141, startAngle, endAngle)}
                        fill={seg.color}
                        stroke="#150C34"
                        strokeWidth={isWinner ? '3.5' : '2'}
                        opacity={
                          turnPhase === 'RESULT' && !isWinner ? 0.65 : 1
                        }
                      />
                      <text
                        x={iconPos.x}
                        y={iconPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="20"
                        transform={`rotate(${midAngle}, ${iconPos.x}, ${iconPos.y})`}
                      >
                        {seg.icon}
                      </text>
                    </g>
                  );
                })}

                {/* Centro de la ruleta */}
                <circle
                  cx="150"
                  cy="150"
                  r="30"
                  fill="#1E1348"
                  stroke="#FACC15"
                  strokeWidth="4"
                />
                <text
                  x="150"
                  y="151"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="22"
                >
                  🎭
                </text>
              </svg>
            </div>
          </div>

          {/* Botón de giro / estado de giro / tarjeta de resultado */}
          <div className="mt-4 w-full">
            {turnPhase === 'READY' && !allSpinsDone && (
              <button
                type="button"
                disabled={!isMyTurn && !amIHost}
                onClick={handleSpinClick}
                className="mimic-btn-3d mimic-btn-mint w-full justify-center py-3.5 text-base font-black tracking-wide"
              >
                <Sparkles className="h-5 w-5" />
                <span>
                  {isMyTurn
                    ? '¡GIRAR MI RULETA GRATIS!'
                    : `GIRANDO TURNO DE ${activePlayer?.name?.toUpperCase()}...`}
                </span>
              </button>
            )}

            {turnPhase === 'SPINNING' && (
              <div className="rounded-2xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-center">
                <p className="animate-pulse text-base font-black text-amber-300">
                  🎡 Girando la ruleta de {activePlayer?.name}... ¡Suerte!
                </p>
              </div>
            )}

            {turnPhase === 'SELECT_TARGET' && activeOutcome && (
              <div className="rounded-2xl border-2 border-rose-400/70 bg-rose-950/70 p-4 text-center">
                <p className="text-lg font-black text-rose-200">
                  {activeOutcome.icon} ¡{activeOutcome.label}! Elegí a quién sabotear:
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {safePlayers
                    .filter((p) => p.id !== activePlayer?.id)
                    .map((rival) => {
                      const repeated =
                        lastSabotageTargetByAttacker[activePlayer?.id] ===
                          rival.id || lastGlobalSabotageTarget === rival.id;
                      return (
                        <button
                          key={rival.id}
                          type="button"
                          disabled={!isMyTurn && !amIHost}
                          onClick={() => handleChooseSabotageTarget(rival.id)}
                          className="mimic-btn-3d mimic-btn-pink mimic-btn-sm"
                        >
                          <span>😈 {rival.name}</span>
                          {shields[rival.id] && <span>🛡️</span>}
                          {repeated && <small>(Repetido)</small>}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {turnPhase === 'RESULT' && activeOutcome && (
              <div className="mimic-fade-in rounded-2xl border-2 border-[#FACC15] bg-gradient-to-br from-[#2B1B64] to-[#1A1040] p-4 text-center shadow-lg">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-3xl">{activeOutcome.icon}</span>
                  <h3 className="text-xl font-black text-[#FFD166]">
                    ¡{activeOutcome.label}!
                  </h3>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-white">
                  {resultSummaryText || activeOutcome.description}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Columna derecha: Participantes y resultados de la ruleta */}
        <section className="flex flex-col justify-between rounded-3xl border-2 border-[#6B54C6]/60 bg-[#1B1142]/90 p-5 shadow-2xl lg:col-span-5">
          <div>
            <h2 className="mb-3 text-xs font-black tracking-wider text-[#C7BAFF] uppercase">
              PARTICIPANTES Y RESULTADOS DE RONDA
            </h2>

            <div className="flex flex-col gap-2.5">
              {safePlayers.map((p, idx) => {
                const isCurrentTurn = !allSpinsDone && idx === turnIndex;
                const playerWheelResult = completedResultsByPlayer[p.id];
                const score = totalScores[p.id] || 0;

                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 transition ${
                      isCurrentTurn
                        ? 'border-amber-400 bg-amber-500/15'
                        : playerWheelResult
                        ? 'border-emerald-400/50 bg-emerald-500/10'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <strong className="text-base font-extrabold text-white">
                          {p.name}
                        </strong>
                        {shields[p.id] && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-pink-500/25 px-2 py-0.5 text-[11px] font-bold text-pink-200"
                            title="Escudo activo"
                          >
                            <Shield className="h-3 w-3" /> Escudo
                          </span>
                        )}
                      </div>

                      {playerWheelResult ? (
                        <span className="mt-0.5 text-xs font-bold text-emerald-300">
                          <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                          {playerWheelResult.icon} {playerWheelResult.label}
                        </span>
                      ) : isCurrentTurn ? (
                        <span className="mt-0.5 text-xs font-bold text-amber-300">
                          {turnPhase === 'SPINNING'
                            ? '🎡 Girando la ruleta...'
                            : '⏳ Esperando su giro...'}
                        </span>
                      ) : (
                        <span className="mt-0.5 text-xs text-white/50">
                          En espera...
                        </span>
                      )}
                    </div>

                    <span className="rounded-xl bg-[#2F216D] px-3 py-1 text-sm font-black text-[#8ECAE6]">
                      {score} pts
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Botón para pasar a la siguiente ronda o al resumen final */}
          {allSpinsDone && (
            <div className="mt-5 border-t border-white/10 pt-4">
              {amIHost ? (
                <button
                  type="button"
                  onClick={onAdvanceAfterWheel}
                  className="mimic-btn-3d mimic-btn-mint w-full justify-center py-3.5 text-base font-black"
                >
                  {roundIndex + 1 < totalRounds ? (
                    <>
                      <span>¡CONTINUAR A LA RONDA {roundIndex + 2}!</span>
                      <ArrowRight className="h-5 w-5" />
                    </>
                  ) : (
                    <>
                      <Trophy className="h-5 w-5" />
                      <span>¡VER RESUMEN FINAL!</span>
                    </>
                  )}
                </button>
              ) : (
                <p className="text-center text-sm font-semibold text-[#C7BAFF]">
                  Esperando a que el anfitrión avance...
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}