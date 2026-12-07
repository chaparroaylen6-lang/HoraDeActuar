// src/components/stage/ChaosWheelStage.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Sparkles,
  Shield,
  Coins,
  Trophy,
  ArrowRight,
  Clock,
  Target,
  Check,
} from 'lucide-react';
import {
  WHEEL_DISPLAY_SLICES,
  executeAuthoritativeSpin,
  persistSabotageTargetSelection,
  getEligibleSabotageTargets,
  fetchRoundWheelSpins,
} from '../../utils/chaosWheelEngine';
import { addCoinsToWallet, getEconomyState } from '../../utils/economyStore';
import { VisualEffectsToggleButton } from './SabotageVisualLayer';
import '../../styles/chaosWheel.css';

const TURN_SPIN_TIMEOUT_SEC = 15;
const TARGET_PICK_TIMEOUT_SEC = 10;

export function ChaosWheelStage({
  matchId,
  roundIndex,
  totalRounds,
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
  // Orden fijo de turnos para esta ronda según los jugadores conectados al abrir la ruleta
  const [turnOrder] = useState(() => players.map((p) => p.id));
  const [spinsByPlayer, setSpinsByPlayer] = useState({});
  const [appliedGroupEvents, setAppliedGroupEvents] = useState([]);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [isAnimatingSpin, setIsAnimatingSpin] = useState(false);
  const [revealedSpin, setRevealedSpin] = useState(null);
  const [confettiParticles, setConfettiParticles] = useState([]);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(TURN_SPIN_TIMEOUT_SEC);
  const [localCoins, setLocalCoins] = useState(() => getEconomyState().coins);

  const processedEventRef = useRef(null);
  const creditedSpinIdsRef = useRef(new Set());
  const resolvedSpinIdsRef = useRef(new Set());
  const spinLockRef = useRef(false);

  // Determinar quién tiene el turno actual
  const currentTurnPlayerId = useMemo(() => {
    return (
      turnOrder.find((pid) => {
        const s = spinsByPlayer[pid];
        return !s || s.applicationStatus === 'pending_target';
      }) || null
    );
  }, [turnOrder, spinsByPlayer]);

  const currentTurnPlayer = useMemo(
    () => players.find((p) => p.id === currentTurnPlayerId) || null,
    [players, currentTurnPlayerId]
  );

  const pendingTargetSpin = useMemo(() => {
    if (!currentTurnPlayerId) return null;
    const s = spinsByPlayer[currentTurnPlayerId];
    return s && s.applicationStatus === 'pending_target' ? s : null;
  }, [currentTurnPlayerId, spinsByPlayer]);

  const allTurnsFinished = turnOrder.length > 0 && !currentTurnPlayerId;
  const completedCount = useMemo(
    () =>
      turnOrder.filter(
        (pid) =>
          spinsByPlayer[pid] &&
          spinsByPlayer[pid].applicationStatus !== 'pending_target'
      ).length,
    [turnOrder, spinsByPlayer]
  );

  // Recuperar giros desde Supabase si hubo reconexión en medio de la fase
  useEffect(() => {
    let mounted = true;
    fetchRoundWheelSpins(matchId, roundIndex).then((rows) => {
      if (!mounted || rows.length === 0) return;
      setSpinsByPlayer((prev) => {
        const merged = { ...prev };
        rows.forEach((r) => {
          merged[r.playerId] = r;
        });
        return merged;
      });
    });
    return () => {
      mounted = false;
    };
  }, [matchId, roundIndex]);

  const triggerConfettiBurst = useCallback(() => {
    if (!visualEffectsEnabled) return;
    const colors = ['#FFD166', '#ADF1C6', '#6BBBF6', '#BC4AC6', '#FF6B6B'];
    const burst = Array.from({ length: 26 }, (_, i) => ({
      id: `${Date.now()}-${i}`,
      left: `${10 + Math.random() * 80}%`,
      delay: `${Math.random() * 0.35}s`,
      color: colors[i % colors.length],
    }));
    setConfettiParticles(burst);
    setTimeout(() => setConfettiParticles([]), 2600);
  }, [visualEffectsEnabled]);

  // Acreditar monedas locales de forma idempotente (1 sola vez por spinId)
  const creditLocalCoinsIfApplicable = useCallback(
    (spin, isDuplicateGroupEvent = false) => {
      if (!spin || creditedSpinIdsRef.current.has(spin.id)) return;
      const payload = spin.rewardPayload || {};
      let coinsToAdd = 0;

      if (spin.playerId === localPlayerId) {
        if (payload.coins) coinsToAdd += payload.coins;
        if (payload.mysteryCoins) coinsToAdd += payload.mysteryCoins;
      }

      if (
        spin.category === 'group_event' &&
        payload.groupCoins &&
        !isDuplicateGroupEvent
      ) {
        coinsToAdd += payload.groupCoins;
      }

      if (coinsToAdd > 0) {
        creditedSpinIdsRef.current.add(spin.id);
        const updated = addCoinsToWallet(coinsToAdd);
        setLocalCoins(updated.coins);
      }
    },
    [localPlayerId]
  );

  // Aplicar efecto definitivo de un giro ya resuelto (puntos, bonos, grupo, escudo, sabotaje)
  const applyResolvedSpinEffects = useCallback(
    (spin) => {
      if (!spin || spin.applicationStatus === 'pending_target') return;
      if (resolvedSpinIdsRef.current.has(spin.id)) return;
      resolvedSpinIdsRef.current.add(spin.id);

      const payload = spin.rewardPayload || {};
      const isDuplicateGroup =
        spin.category === 'group_event' &&
        appliedGroupEvents.includes(spin.outcomeId);

      // Monedas locales en cada cliente
      creditLocalCoinsIfApplicable(spin, isDuplicateGroup);

      // El anfitrión actualiza el estado compartido autoritativo de la partida
      if (!amIHost) return;

      if (spin.category === 'points' && payload.points) {
        onUpdateTotalScores((prev) => ({
          ...prev,
          [spin.playerId]: (prev[spin.playerId] || 0) + payload.points,
        }));
      }

      if (spin.category === 'bonus') {
        if (payload.mysteryPoints) {
          onUpdateTotalScores((prev) => ({
            ...prev,
            [spin.playerId]: (prev[spin.playerId] || 0) + payload.mysteryPoints,
          }));
        } else if (payload.buffType) {
          // Las bonificaciones no se acumulan infinitamente: máximo 1 buff activo por jugador
          onUpdateNextRoundBuffs((prev) => ({
            ...prev,
            [spin.playerId]: {
              buffType: payload.buffType,
              label: spin.outcomeLabel,
            },
          }));
        }
      }

      if (spin.category === 'group_event' && !isDuplicateGroup) {
        setAppliedGroupEvents((prev) => [...prev, spin.outcomeId]);

        if (payload.groupPoints) {
          onUpdateTotalScores((prev) => {
            const next = { ...prev };
            players.forEach((p) => {
              next[p.id] = (next[p.id] || 0) + payload.groupPoints;
            });
            return next;
          });
        }

        if (payload.groupNextRoundPoints) {
          onUpdateGroupNextRoundPoints((prev) =>
            Math.max(prev, payload.groupNextRoundPoints)
          );
        }
      }

      if (spin.category === 'protection') {
        // Límite estricto de 1 escudo almacenado por participante
        onUpdateShields((prev) => ({
          ...prev,
          [spin.playerId]: true,
        }));
      }

      if (
        spin.category === 'sabotage' &&
        spin.sabotageTargetId &&
        spin.applicationStatus !== 'no_valid_target'
      ) {
        const targetId = spin.sabotageTargetId;
        const targetHadShield = Boolean(shields[targetId]);

        onUpdateSabotageHistory(spin.playerId, targetId);

        if (targetHadShield || spin.applicationStatus === 'blocked_by_shield') {
          // Consumir el escudo del objetivo y bloquear el sabotaje
          onUpdateShields((prev) => ({
            ...prev,
            [targetId]: false,
          }));
        } else {
          // Aplicar efecto visual cómico por máximo 1 ronda (nunca quita puntos/monedas)
          onUpdateActiveSabotages((prev) => ({
            ...prev,
            [targetId]: {
              sabotageType: payload.sabotageType,
              label: spin.outcomeLabel,
              fromPlayerName: spin.playerName,
            },
          }));
        }
      }
    },
    [
      amIHost,
      appliedGroupEvents,
      creditLocalCoinsIfApplicable,
      onUpdateTotalScores,
      players,
      onUpdateNextRoundBuffs,
      onUpdateGroupNextRoundPoints,
      onUpdateShields,
      shields,
      onUpdateSabotageHistory,
      onUpdateActiveSabotages,
    ]
  );

  // Reproducir animación sincronizada cuando llega un giro nuevo
  const animateSpinVisual = useCallback(
    (spinRecord) => {
      const sliceIdx = spinRecord.rewardPayload?.sliceIndex ?? 0;
      const sliceAngle = 360 / WHEEL_DISPLAY_SLICES.length;
      const targetAngle =
        360 * 5 + (360 - sliceIdx * sliceAngle - sliceAngle / 2);

      setIsAnimatingSpin(true);
      setRevealedSpin(null);
      setWheelRotation((prev) => prev - (prev % 360) + targetAngle);

      setTimeout(() => {
        setIsAnimatingSpin(false);
        setRevealedSpin(spinRecord);
        triggerConfettiBurst();
        if (spinRecord.applicationStatus !== 'pending_target') {
          applyResolvedSpinEffects(spinRecord);
        }
      }, 3100);
    },
    [triggerConfettiBurst, applyResolvedSpinEffects]
  );

  // Escuchar eventos Realtime de la ruleta
  useEffect(() => {
    if (!lastEvent || processedEventRef.current === lastEvent.receivedAt) return;
    processedEventRef.current = lastEvent.receivedAt;

    const { type, data } = lastEvent;

    if (type === 'CHAOS_WHEEL_SPIN_RESULT' && data?.spin) {
      const incoming = data.spin;
      if (incoming.roundNumber !== roundIndex) return;

      setSpinsByPlayer((prev) => {
        if (
          prev[incoming.playerId] &&
          prev[incoming.playerId].applicationStatus !== 'pending_target'
        ) {
          return prev;
        }
        return {
          ...prev,
          [incoming.playerId]: incoming,
        };
      });

      animateSpinVisual(incoming);
    }

    if (type === 'CHAOS_WHEEL_SABOTAGE_RESOLVED' && data?.spin) {
      const resolved = data.spin;
      if (resolved.roundNumber !== roundIndex) return;

      setSpinsByPlayer((prev) => ({
        ...prev,
        [resolved.playerId]: resolved,
      }));
      setRevealedSpin(resolved);
      applyResolvedSpinEffects(resolved);
    }
  }, [lastEvent, roundIndex, animateSpinVisual, applyResolvedSpinEffects]);

  // Ejecutar giro del jugador actual (manual o automático por desconexión/timeout)
  const triggerSpinForPlayer = useCallback(
    async (targetPlayer, autoResolveDisconnect = false) => {
      if (!targetPlayer || spinLockRef.current || isAnimatingSpin) return;
      if (spinsByPlayer[targetPlayer.id]) return;

      spinLockRef.current = true;
      try {
        const record = await executeAuthoritativeSpin({
          matchId,
          roundNumber: roundIndex,
          player: targetPlayer,
          existingSpins: spinsByPlayer,
          players,
          lastTargetByAttacker: lastSabotageTargetByAttacker,
          lastGlobalTargetId: lastGlobalSabotageTarget,
          autoResolveDisconnect,
        });

        setSpinsByPlayer((prev) => ({
          ...prev,
          [targetPlayer.id]: record,
        }));

        broadcastEvent('CHAOS_WHEEL_SPIN_RESULT', { spin: record });
        animateSpinVisual(record);
      } finally {
        setTimeout(() => {
          spinLockRef.current = false;
        }, 500);
      }
    },
    [
      isAnimatingSpin,
      spinsByPlayer,
      matchId,
      roundIndex,
      players,
      lastSabotageTargetByAttacker,
      lastGlobalSabotageTarget,
      broadcastEvent,
      animateSpinVisual,
    ]
  );

  // Confirmar objetivo elegido para un sabotaje
  const handleConfirmSabotageTarget = useCallback(
    async (targetPlayerId) => {
      if (!pendingTargetSpin) return;
      const blockedByShield = Boolean(shields[targetPlayerId]);

      const finalStatus = await persistSabotageTargetSelection({
        matchId,
        roundNumber: roundIndex,
        attackerId: pendingTargetSpin.playerId,
        targetPlayerId,
        blockedByShield,
      });

      const updatedSpin = {
        ...pendingTargetSpin,
        sabotageTargetId: targetPlayerId,
        applicationStatus: finalStatus,
      };

      setSpinsByPlayer((prev) => ({
        ...prev,
        [updatedSpin.playerId]: updatedSpin,
      }));
      setRevealedSpin(updatedSpin);
      applyResolvedSpinEffects(updatedSpin);

      broadcastEvent('CHAOS_WHEEL_SABOTAGE_RESOLVED', { spin: updatedSpin });
    },
    [
      pendingTargetSpin,
      shields,
      matchId,
      roundIndex,
      applyResolvedSpinEffects,
      broadcastEvent,
    ]
  );

  // Temporizador por turno + resolución automática ante desconexión o AFK
  useEffect(() => {
    if (allTurnsFinished || isAnimatingSpin || !currentTurnPlayerId) return;

    const isPickingTarget = Boolean(pendingTargetSpin);
    const initialSec = isPickingTarget
      ? TARGET_PICK_TIMEOUT_SEC
      : TURN_SPIN_TIMEOUT_SEC;
    setTurnSecondsLeft(initialSec);

    // Si el jugador del turno se desconectó de la sala antes de girar, el anfitrión resuelve rápido
    const isDisconnected = !players.some((p) => p.id === currentTurnPlayerId);
    if (amIHost && isDisconnected) {
      const ghostPlayer = {
        id: currentTurnPlayerId,
        name: 'Jugador desconectado',
      };
      const t = setTimeout(() => {
        if (isPickingTarget) {
          const valid = getEligibleSabotageTargets({
            attackerId: currentTurnPlayerId,
            players,
            lastTargetByAttacker: lastSabotageTargetByAttacker,
            lastGlobalTargetId: lastGlobalSabotageTarget,
          });
          if (valid[0]) handleConfirmSabotageTarget(valid[0].id);
        } else {
          triggerSpinForPlayer(ghostPlayer, true);
        }
      }, 900);
      return () => clearTimeout(t);
    }

    const interval = setInterval(() => {
      setTurnSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (amIHost) {
            if (isPickingTarget) {
              const valid = getEligibleSabotageTargets({
                attackerId: currentTurnPlayerId,
                players,
                lastTargetByAttacker: lastSabotageTargetByAttacker,
                lastGlobalTargetId: lastGlobalSabotageTarget,
              });
              if (valid[0]) handleConfirmSabotageTarget(valid[0].id);
            } else if (currentTurnPlayer) {
              triggerSpinForPlayer(currentTurnPlayer, true);
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [
    allTurnsFinished,
    isAnimatingSpin,
    currentTurnPlayerId,
    pendingTargetSpin,
    players,
    amIHost,
    currentTurnPlayer,
    lastSabotageTargetByAttacker,
    lastGlobalSabotageTarget,
    triggerSpinForPlayer,
    handleConfirmSabotageTarget,
  ]);

  const isMyTurnToSpin =
    currentTurnPlayerId === localPlayerId &&
    !pendingTargetSpin &&
    !isAnimatingSpin;

  const isMyTurnToPickTarget =
    pendingTargetSpin?.playerId === localPlayerId && !isAnimatingSpin;

  const eligibleTargetsForPending = useMemo(() => {
    if (!pendingTargetSpin) return [];
    return getEligibleSabotageTargets({
      attackerId: pendingTargetSpin.playerId,
      players,
      lastTargetByAttacker: lastSabotageTargetByAttacker,
      lastGlobalTargetId: lastGlobalSabotageTarget,
    });
  }, [
    pendingTargetSpin,
    players,
    lastSabotageTargetByAttacker,
    lastGlobalSabotageTarget,
  ]);

  return (
    <main className="mimic-main-container mimic-fade-in relative">
      {/* Partículas de confeti al revelar resultado */}
      {visualEffectsEnabled && confettiParticles.length > 0 && (
        <div className="chaos-confetti-layer" aria-hidden="true">
          {confettiParticles.map((p) => (
            <span
              key={p.id}
              className="chaos-confetti-piece"
              style={{
                left: p.left,
                animationDelay: p.delay,
                backgroundColor: p.color,
              }}
            />
          ))}
        </div>
      )}

      {/* Cabecera de la Ruleta del Caos */}
      <div className="mimic-phase-banner">
        <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD166]/20 px-3.5 py-1 text-xs font-black text-[#FFD166]">
            <Sparkles className="h-4 w-4" />
            <span>RULETA DEL CAOS · POST-RONDA {roundIndex + 1}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD166]/50 bg-[#150C34] px-3 py-1 font-mono text-xs font-black text-[#FFD166]">
            <Coins className="h-3.5 w-3.5" />
            <span>{localCoins}</span>
          </span>

          <VisualEffectsToggleButton
            enabled={visualEffectsEnabled}
            onToggle={onToggleVisualEffects}
          />
        </div>

        <h2>🎡 ¡Girá la Ruleta del Caos!</h2>
        <p>
          Progreso de la sala:{' '}
          <strong>
            {completedCount} de {turnOrder.length}
          </strong>{' '}
          giros completados
        </p>
      </div>

      {/* ====================================================================
          ZONA DE GIRO ACTIVO (MIENTRAS QUEDEN PARTICIPANTES POR GIRAR)
         ==================================================================== */}
      {!allTurnsFinished && (
        <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Columna izquierda: Ruleta SVG + Botón de Giro / Resultado */}
          <section className="flex flex-col items-center justify-center gap-4 rounded-3xl border-2 border-[#FFD166]/45 bg-[#1B103A]/95 p-5 shadow-2xl">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-[#ADF1C6]">
                Turno actual:{' '}
                <strong className="text-white">
                  {currentTurnPlayer?.name || 'Resolviendo...'}
                </strong>
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-black text-[#FFD166]">
                <Clock className="h-3.5 w-3.5" />
                <span>{turnSecondsLeft}s</span>
              </span>
            </div>

            {/* Ruleta SVG de 12 casillas coloridas */}
            <div className="chaos-wheel-assembly">
              <div className="chaos-wheel-needle" />
              <div
                className="chaos-wheel-rotor"
                style={{ transform: `rotate(${wheelRotation}deg)` }}
              >
                <svg viewBox="0 0 320 320" className="h-full w-full">
                  {WHEEL_DISPLAY_SLICES.map((slice, i) => {
                    const total = WHEEL_DISPLAY_SLICES.length;
                    const angle = 360 / total;
                    const startDeg = i * angle - 90;
                    const endDeg = startDeg + angle;
                    const startRad = (startDeg * Math.PI) / 180;
                    const endRad = (endDeg * Math.PI) / 180;

                    const x1 = 160 + 152 * Math.cos(startRad);
                    const y1 = 160 + 152 * Math.sin(startRad);
                    const x2 = 160 + 152 * Math.cos(endRad);
                    const y2 = 160 + 152 * Math.sin(endRad);

                    const midDeg = startDeg + angle / 2;
                    const midRad = (midDeg * Math.PI) / 180;
                    const iconX = 160 + 104 * Math.cos(midRad);
                    const iconY = 160 + 104 * Math.sin(midRad);

                    return (
                      <g key={slice.id}>
                        <path
                          d={`M160,160 L${x1},${y1} A152,152 0 0,1 ${x2},${y2} Z`}
                          fill={slice.color}
                          stroke="#150C34"
                          strokeWidth="2.5"
                        />
                        <text
                          x={iconX}
                          y={iconY}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="22"
                          transform={`rotate(${midDeg + 90}, ${iconX}, ${iconY})`}
                        >
                          {slice.icon}
                        </text>
                      </g>
                    );
                  })}
                  <circle
                    cx="160"
                    cy="160"
                    r="34"
                    fill="#150C34"
                    stroke="#FFD166"
                    strokeWidth="5"
                  />
                  <text
                    x="160"
                    y="162"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="22"
                  >
                    🎭
                  </text>
                </svg>
              </div>
            </div>

            {/* Acción del turno actual */}
            {isMyTurnToSpin && (
              <button
                type="button"
                onClick={() => triggerSpinForPlayer(currentTurnPlayer, false)}
                className="mimic-btn-3d mimic-btn-mint mimic-btn-xl"
              >
                <Sparkles className="h-6 w-6" />
                <span>¡GIRAR MI RULETA GRATIS!</span>
              </button>
            )}

            {!isMyTurnToSpin && !isMyTurnToPickTarget && !revealedSpin && (
              <p className="text-xs font-bold text-[#C1B3F1]">
                {isAnimatingSpin
                  ? `🎡 Girando la ruleta de ${currentTurnPlayer?.name}...`
                  : `Esperando a que ${currentTurnPlayer?.name} gire su ruleta...`}
              </p>
            )}

            {/* Tarjeta de resultado revelado */}
            {revealedSpin && (
              <div className="w-full space-y-2 rounded-2xl border-2 border-[#FFD166]/60 bg-[#150C34] p-4 text-center">
                <div className="text-3xl">
                  {revealedSpin.rewardPayload?.icon || '✨'}
                </div>
                <h3 className="text-base font-black text-[#FFD166]">
                  {revealedSpin.playerName}:{' '}
                  {revealedSpin.rewardPayload?.resolvedSummary ||
                    revealedSpin.outcomeLabel}
                </h3>
                <p className="text-xs text-[#C1B3F1]">
                  {revealedSpin.rewardPayload?.description}
                </p>

                {revealedSpin.applicationStatus === 'blocked_by_shield' && (
                  <p className="rounded-xl bg-purple-500/25 px-3 py-1.5 text-xs font-black text-purple-200">
                    🛡️ ¡El objetivo tenía un Escudo Protector y bloqueó el
                    sabotaje!
                  </p>
                )}

                {revealedSpin.applicationStatus === 'no_valid_target' && (
                  <p className="text-xs font-bold text-[#ADF1C6]">
                    🎉 ¡Sin otros objetivos en sala: lluvia de confeti de
                    celebración!
                  </p>
                )}
              </div>
            )}

            {/* Selector de objetivo cuando el jugador local sacó un Sabotaje */}
            {isMyTurnToPickTarget && (
              <div className="w-full space-y-2.5 rounded-2xl border-2 border-rose-400 bg-rose-500/15 p-4">
                <div className="flex items-center justify-center gap-1.5 text-xs font-black text-rose-200">
                  <Target className="h-4 w-4" />
                  <span>
                    ¡Elegí a quién aplicar {pendingTargetSpin.outcomeLabel}!
                  </span>
                </div>
                <p className="text-center text-[11px] text-[#C1B3F1]">
                  Efecto 100% visual y cómico por 1 ronda (no quita puntos ni
                  monedas)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {eligibleTargetsForPending.map((target) => (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => handleConfirmSabotageTarget(target.id)}
                      className="flex items-center justify-between rounded-xl border border-white/25 bg-[#150C34] px-3 py-2 text-xs font-black text-white hover:border-[#FFD166]"
                    >
                      <span>{target.name}</span>
                      {shields[target.id] ? (
                        <span className="text-[10px] text-purple-300">
                          🛡️ Escudo
                        </span>
                      ) : (
                        <span className="text-[10px] text-rose-300">Elegir</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Columna derecha: Lista de participantes y estado de giros */}
          <section className="space-y-2.5 rounded-3xl border border-[#C1B3F1]/25 bg-[#1B103A]/85 p-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#C1B3F1]">
              Participantes y resultados de ronda
            </h3>

            <div className="space-y-2">
              {turnOrder.map((pid) => {
                const playerObj = players.find((p) => p.id === pid);
                const spin = spinsByPlayer[pid];
                const isTurn = pid === currentTurnPlayerId;
                const score = totalScores[pid] || 0;

                return (
                  <div
                    key={pid}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 ${
                      isTurn
                        ? 'border-[#FFD166] bg-[#FFD166]/15'
                        : spin
                        ? 'border-[#ADF1C6]/40 bg-[#150C34]/90'
                        : 'border-white/10 bg-[#150C34]/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <strong className="truncate text-sm text-white">
                          {playerObj?.name || spin?.playerName || 'Jugador'}
                        </strong>
                        {shields[pid] && (
                          <span title="Escudo activo (máx. 1)">🛡️</span>
                        )}
                      </div>

                      <p className="truncate text-xs text-[#C1B3F1]">
                        {spin ? (
                          <span className="text-[#ADF1C6] font-bold">
                            {spin.rewardPayload?.icon}{' '}
                            {spin.rewardPayload?.resolvedSummary ||
                              spin.outcomeLabel}
                          </span>
                        ) : isTurn ? (
                          <span className="text-[#FFD166] font-bold">
                            🎡 Girando ahora...
                          </span>
                        ) : (
                          '⏳ Esperando turno'
                        )}
                      </p>
                    </div>

                    <span className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-xs font-black text-[#6BBBF6]">
                      {score} pts
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ====================================================================
          RESUMEN COMPLETO DE LA RULETA + BOTÓN SIGUIENTE RONDA
         ==================================================================== */}
      {allTurnsFinished && (
        <section className="space-y-4 rounded-3xl border-2 border-[#ADF1C6]/50 bg-[#1B103A]/95 p-5 shadow-2xl">
          <div className="text-center">
            <h3 className="text-xl font-black text-[#ADF1C6]">
              ✨ ¡Todos giraron! Resumen de la Ruleta del Caos
            </h3>
            <p className="text-xs text-[#C1B3F1]">
              Los puntos, monedas, escudos y efectos cómicos ya quedaron
              aplicados para la siguiente ronda
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {turnOrder.map((pid) => {
              const spin = spinsByPlayer[pid];
              const playerObj = players.find((p) => p.id === pid);
              const targetObj = spin?.sabotageTargetId
                ? players.find((p) => p.id === spin.sabotageTargetId)
                : null;

              return (
                <div
                  key={pid}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#150C34] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Check className="h-4 w-4 text-[#ADF1C6]" />
                      <strong className="truncate text-sm text-white">
                        {playerObj?.name || spin?.playerName}
                      </strong>
                      {shields[pid] && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-purple-500/25 px-2 py-0.5 text-[10px] font-black text-purple-200">
                          <Shield className="h-3 w-3" /> Escudo
                        </span>
                      )}
                    </div>

                    {spin && (
                      <p className="mt-1 text-xs font-bold text-[#FFD166]">
                        {spin.rewardPayload?.icon}{' '}
                        {spin.rewardPayload?.resolvedSummary || spin.outcomeLabel}
                        {targetObj
                          ? spin.applicationStatus === 'blocked_by_shield'
                            ? ` → 🛡️ Bloqueado por ${targetObj.name}`
                            : ` → 🎯 ${targetObj.name}`
                          : ''}
                      </p>
                    )}
                  </div>

                  <span className="rounded-xl bg-[#6BBBF6]/20 px-3 py-1.5 font-mono text-xs font-black text-[#6BBBF6]">
                    {totalScores[pid] || 0} pts
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center pt-2">
            {amIHost ? (
              <button
                type="button"
                onClick={onAdvanceAfterWheel}
                className="mimic-btn-3d mimic-btn-mint mimic-btn-xl"
              >
                {roundIndex + 1 < totalRounds ? (
                  <>
                    <span>SIGUIENTE RONDA</span>
                    <ArrowRight className="h-6 w-6" />
                  </>
                ) : (
                  <>
                    <Trophy className="h-6 w-6" />
                    <span>VER RESUMEN DE LA PARTIDA</span>
                  </>
                )}
              </button>
            ) : (
              <p className="mimic-waiting-host">
                Esperando a que el anfitrión inicie la siguiente ronda...
              </p>
            )}
          </div>
        </section>
      )}
    </main>
  );
}