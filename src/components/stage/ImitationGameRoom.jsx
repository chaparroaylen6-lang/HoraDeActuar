// src/components/stage/ImitationGameRoom.jsx
import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Upload,
  Users,
  Copy,
  Check,
  Trophy,
  Sparkles,
  ArrowLeft,
  Trash2,
  ShieldCheck,
  Lock,
  Activity,
  Music,
  Waves,
  ChevronRight,
  Bot,
  PackagePlus,
  Clock,
} from 'lucide-react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';
import { MicrophoneStand } from './MicrophoneStand';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import { usePlaybackLipSync } from '../../hooks/usePlaybackLipSync';
import { evaluateVoiceSimilarity } from '../../hooks/audioSimilarity';
import { cleanupRoomMedia, uploadRoomMedia } from '../../utils/mediaStorage';
import {
  assignAudiosForRound,
  createSampleSynthAudio,
  createMockBotPlayers,
} from '../../utils/imitationGameLogic';
import { buildDefaultAudioPool, getAudioDurationSec } from '../../utils/defaultAudios';

export function ImitationGameRoom({
  currentPlayer,
  roomCode,
  isCreator,
  isHost,
  amIHost: amIHostProp,
  settings,
  initialAudios = [],
  onExit,
  onLeaveRoom,
  onGameEnd,
  onFinishGame,
}) {
  const effectiveIsCreator = Boolean(isCreator ?? isHost ?? amIHostProp ?? false);

  // Estado de sala privada y permisos
  const [copiedCode, setCopiedCode] = useState(false);
  const [allowGuestUploads, setAllowGuestUploads] = useState(true);
  const [totalRounds, setTotalRounds] = useState(settings?.totalRounds || 3);
  const [scoresByPlayer, setScoresByPlayer] = useState({
    [currentPlayer.playerId]: 0,
  });
  const [uploadError, setUploadError] = useState('');
  const [roomError, setRoomError] = useState('');

  // Participantes y sus puntajes acumulados
  const [players, setPlayers] = useState([
    {
      id: currentPlayer.playerId,
      name: currentPlayer.name,
      avatar: currentPlayer.avatar,
      score: 0,
      isHost: true,
    },
  ]);

  // Banco de audios de referencia de la sala (inicia precargado con el paquete predeterminado)
  const [audioPool, setAudioPool] = useState(() => buildDefaultAudioPool(initialAudios));
  const [usedAudioIds, setUsedAudioIds] = useState(new Set());
  const [newAudioTitle, setNewAudioTitle] = useState('');

  // Fases de partida: 'lobby' | 'performing' | 'roundResult' | 'finalPodium'
  const [phase, setPhase] = useState('lobby');
  const [currentRound, setCurrentRound] = useState(1);
  const [assignedAudio, setAssignedAudio] = useState(null);
  const [assignedDurationSec, setAssignedDurationSec] = useState(10);
  const [assignments, setAssignments] = useState({});
  const [hasRecordedTake, setHasRecordedTake] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastEvaluation, setLastEvaluation] = useState(null);
  const [bestClip, setBestClip] = useState(null);

  // Grabadora para subir audios de referencia en el lobby
  const lobbyRecorder = useVoiceRecorder({ maxDurationSec: 12, threshold: 16 });
  const processedLobbyBlobRef = useRef(null);

  // Grabadora de UNA SOLA TOMA sincronizada con la duración del audio asignado
  const stageRecorder = useVoiceRecorder({
    maxDurationSec: assignedDurationSec,
    threshold: 16,
  });

  // Lip-sync al reproducir la imitación en resultados
  const resultImitAudioRef = useRef(null);
  const isPlayingResultImit = usePlaybackLipSync(resultImitAudioRef);

  const { onlinePlayers, amIHost, broadcastEvent } = useMultiplayerRoom({
    roomCode,
    currentPlayer,
    isCreator: effectiveIsCreator,
    gameMode: 'imitation',
    onEvent: (type, data, senderId) => {
      if (type === 'REQUEST_ROOM_SYNC' && amIHost) {
        broadcastEvent('FULL_ROOM_SYNC', {
          gameMode: 'imitation',
          allowGuestUploads,
          totalRounds,
          audioPool,
          scoresByPlayer,
          phase,
          currentRound,
          assignments,
        });
      }
      if (type === 'FULL_ROOM_SYNC') {
        if (typeof data.allowGuestUploads === 'boolean') {
          setAllowGuestUploads(data.allowGuestUploads);
        }
        if (data.totalRounds) {
          setTotalRounds(data.totalRounds);
        }
        if (Array.isArray(data.audioPool) && data.audioPool.length > 0) {
          setAudioPool(data.audioPool);
        }
        setScoresByPlayer(data.scoresByPlayer || {});
        setAssignments(data.assignments || {});
        setCurrentRound(data.currentRound || 1);
        if (data.phase) {
          setPhase(data.phase);
        }
        const syncedAudio = data.assignments?.[currentPlayer.playerId];
        if (syncedAudio) {
          setAssignedAudio(syncedAudio);
          setUsedAudioIds((prev) => new Set([...prev, syncedAudio.id]));
        }
      }
      if (type === 'ROOM_SETTINGS_UPDATED') {
        setAllowGuestUploads(data.allowGuestUploads);
        setTotalRounds(data.totalRounds);
      }
      if (type === 'ADD_REFERENCE_AUDIO') {
        setAudioPool((prev) =>
          prev.some((item) => item.id === data.audioItem.id)
            ? prev
            : [...prev, data.audioItem]
        );
      }
      if (type === 'SYNC_AUDIO_POOL' && Array.isArray(data.audioPool)) {
        setAudioPool(data.audioPool);
      }
      if (type === 'REMOVE_REFERENCE_AUDIO') {
        setAudioPool((prev) => prev.filter((item) => item.id !== data.audioId));
      }
      if (type === 'ROUND_STARTED') {
        const myAudio = data.assignments[currentPlayer.playerId];
        setAssignments(data.assignments);
        setAssignedAudio(myAudio);
        setUsedAudioIds((prev) =>
          new Set([...prev, myAudio?.id].filter(Boolean))
        );
        setCurrentRound(data.roundNum);
        setHasRecordedTake(false);
        setLastEvaluation(null);
        stageRecorder.resetRecording();
        setPhase('performing');
      }
      if (type === 'SCORE_UPDATED' && senderId) {
        setScoresByPlayer((prev) => ({
          ...prev,
          [senderId]: (prev[senderId] || 0) + data.pointsEarned,
        }));
      }
      if (type === 'MATCH_STARTED') {
        setScoresByPlayer(data.scoresByPlayer);
      }
      if (type === 'RETURN_TO_LOBBY') {
        setPhase('lobby');
      }
      if (type === 'MATCH_FINISHED') {
        const finishCallback = onGameEnd || onFinishGame;
        if (finishCallback) {
          finishCallback({
            players: sortedLeaderboard,
            scores: scoresByPlayer,
            bestClip,
          });
        } else {
          setPhase('finalPodium');
        }
      }
    },
  });

  // Medir la duración exacta en segundos apenas se recibe o asigna el audio de la ronda
  useEffect(() => {
    let cancelled = false;
    if (!assignedAudio?.url) {
      setAssignedDurationSec(10);
      return;
    }

    getAudioDurationSec(assignedAudio.url).then((exactSec) => {
      if (!cancelled) {
        setAssignedDurationSec(exactSec);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [assignedAudio]);

  useEffect(() => {
    setPlayers((prev) => {
      const realPlayers = onlinePlayers.map((player) => ({
        id: player.id,
        name: player.name,
        avatar: player.avatar,
        score: scoresByPlayer[player.id] || 0,
        isHost: player.isHost,
      }));
      return [...realPlayers, ...prev.filter((player) => player.isBot)];
    });
  }, [onlinePlayers, scoresByPlayer]);

  const canUploadAudio = amIHost || allowGuestUploads;

  const handleCopyInvite = () => {
    const inviteText = `${window.location.origin}/?sala=${roomCode}&modo=imitation`;
    navigator.clipboard.writeText(inviteText);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Cargar o mezclar el paquete de 15 audios predeterminados con un clic
  const handleLoadDefaultPack = async () => {
    const defaults = buildDefaultAudioPool(initialAudios);
    const existingIds = new Set(audioPool.map((item) => item.id));
    const missingPresets = defaults.filter((item) => !existingIds.has(item.id));
    const mergedPool = [...audioPool, ...missingPresets];

    setAudioPool(mergedPool);
    if (amIHost) {
      await broadcastEvent('SYNC_AUDIO_POOL', { audioPool: mergedPool });
    }
  };

  const addReferenceAudio = async (fileOrBlob, title) => {
    const publicUrl = await uploadRoomMedia(roomCode, fileOrBlob, 'ref_audio');
    const newItem = {
      id: crypto.randomUUID(),
      title,
      ownerId: currentPlayer.playerId,
      ownerName: currentPlayer.name,
      url: publicUrl,
    };

    setAudioPool((prev) => [...prev, newItem]);
    await broadcastEvent('ADD_REFERENCE_AUDIO', { audioItem: newItem });
  };

  const handleExit = async () => {
    if (amIHost) {
      try {
        await cleanupRoomMedia(roomCode);
      } catch (error) {
        console.error('No se pudieron eliminar los archivos temporales de la sala:', error);
        setRoomError('No se pudieron limpiar los archivos de la sala. Intenta salir de nuevo.');
        return;
      }
    }
    (onExit || onLeaveRoom)?.();
  };

  // Subir archivo de audio de referencia al banco de la sala
  const handleUploadReferenceFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !canUploadAudio) return;

    const title = newAudioTitle.trim() || file.name.replace(/\.[^/.]+$/, '');
    setUploadError('');
    try {
      await addReferenceAudio(file, title);
      setNewAudioTitle('');
    } catch (error) {
      console.error('No se pudo subir el audio de referencia:', error);
      setUploadError('No se pudo subir el audio. Inténtalo de nuevo.');
    } finally {
      e.target.value = '';
    }
  };

  // Guardar audio de referencia grabado desde el micrófono en el lobby
  useEffect(() => {
    const blob = lobbyRecorder.audioBlob;
    if (blob && !lobbyRecorder.isRecording && processedLobbyBlobRef.current !== blob) {
      processedLobbyBlobRef.current = blob;
      const title =
        newAudioTitle.trim() || `Audio de ${currentPlayer.name} #${audioPool.length + 1}`;
      const addRecordedReference = async () => {
        setUploadError('');
        try {
          await addReferenceAudio(blob, title);
          setNewAudioTitle('');
        } catch (error) {
          console.error('No se pudo subir el audio grabado:', error);
          setUploadError('No se pudo subir el audio grabado. Inténtalo de nuevo.');
        } finally {
          lobbyRecorder.resetRecording();
        }
      };
      addRecordedReference();
    }
  }, [lobbyRecorder.audioBlob, lobbyRecorder.isRecording]);

  // Botón de prueba rápida para simular invitados con audios propios
  const handleAddDemoBots = () => {
    const bots = createMockBotPlayers();
    setPlayers((prev) => {
      const withoutOldBots = prev.filter((p) => !p.isBot);
      return [...withoutOldBots, ...bots];
    });

    const botAudios = [
      createSampleSynthAudio('demo-1', 'Tono Ascendente (Sofi)', 'bot-1', 'Sofi (Bot)', 240),
      createSampleSynthAudio('demo-2', 'Melodía Grave (Mateo)', 'bot-2', 'Mateo (Bot)', 175),
      createSampleSynthAudio('demo-3', 'Cadencia Rápida (Sofi)', 'bot-1', 'Sofi (Bot)', 310),
    ];

    setAudioPool((prev) => {
      const withoutDemo = prev.filter((a) => !a.id.startsWith('demo-'));
      return [...withoutDemo, ...botAudios];
    });
  };

  // Iniciar ronda
  const startRound = (roundNum) => {
    if (!amIHost) return;
    const roundAssignments = assignAudiosForRound(players, audioPool, usedAudioIds);
    const myAssigned = roundAssignments[currentPlayer.playerId];

    setAssignments(roundAssignments);
    setAssignedAudio(myAssigned);
    setUsedAudioIds((prev) =>
      new Set([...prev, ...Object.values(roundAssignments).map((audio) => audio.id)])
    );
    setHasRecordedTake(false);
    setLastEvaluation(null);
    stageRecorder.resetRecording();
    setCurrentRound(roundNum);
    setPhase('performing');
    broadcastEvent('ROUND_STARTED', { assignments: roundAssignments, roundNum });
  };

  const handleStartMatch = async () => {
    if (!amIHost || audioPool.length === 0) return;
    setPlayers((prev) => prev.map((p) => ({ ...p, score: 0 })));
    const resetScores = Object.fromEntries(
      players.filter((player) => !player.isBot).map((player) => [player.id, 0])
    );
    setScoresByPlayer(resetScores);
    await broadcastEvent('MATCH_STARTED', { scoresByPlayer: resetScores });
    setUsedAudioIds(new Set());
    setBestClip(null);
    startRound(1);
  };

  // Cuando termina la grabación EN UNA SOLA TOMA en el escenario -> Evaluar automáticamente
  useEffect(() => {
    if (
      phase === 'performing' &&
      hasRecordedTake &&
      !stageRecorder.isRecording &&
      stageRecorder.audioBlob &&
      assignedAudio &&
      !isAnalyzing
    ) {
      const runEvaluation = async () => {
        setIsAnalyzing(true);
        const result = await evaluateVoiceSimilarity(assignedAudio.url, stageRecorder.audioBlob);

        setScoresByPlayer((prev) => ({
          ...prev,
          [currentPlayer.playerId]: (prev[currentPlayer.playerId] || 0) + result.totalPoints,
        }));
        broadcastEvent('SCORE_UPDATED', { pointsEarned: result.totalPoints });

        setPlayers((prevPlayers) =>
          prevPlayers.map((p) => {
            if (p.id === currentPlayer.playerId) {
              return { ...p, score: p.score + result.totalPoints };
            }
            if (p.isBot) {
              const botRoundScore = Math.floor(420 + Math.random() * 430);
              return { ...p, score: p.score + botRoundScore };
            }
            return p;
          })
        );

        setBestClip((prevBest) => {
          if (!prevBest || result.totalPoints >= prevBest.score) {
            return {
              playerName: currentPlayer.name,
              soundTitle: assignedAudio.title,
              audioUrl: stageRecorder.audioUrl,
              score: result.totalPoints,
            };
          }
          return prevBest;
        });

        setLastEvaluation({
          ...result,
          imitationUrl: stageRecorder.audioUrl,
          originalAudio: assignedAudio,
        });

        setIsAnalyzing(false);
        setPhase('roundResult');
      };

      runEvaluation();
    }
  }, [
    phase,
    hasRecordedTake,
    stageRecorder.isRecording,
    stageRecorder.audioBlob,
    assignedAudio,
  ]);

  // Inicia grabación con la duración exacta (en segundos) del audio asignado
  const handleStartSingleTake = () => {
    if (hasRecordedTake) return;
    setHasRecordedTake(true);
    stageRecorder.startRecording(assignedDurationSec);
  };

  const sortedLeaderboard = [...players].sort((a, b) => b.score - a.score);

  const handleFinishMatch = () => {
    broadcastEvent('MATCH_FINISHED');
    const finishCallback = onGameEnd || onFinishGame;
    if (finishCallback) {
      finishCallback({
        players: sortedLeaderboard,
        scores: scoresByPlayer,
        bestClip,
      });
    } else {
      setPhase('finalPodium');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4">
      {/* BARRA SUPERIOR DE SALA */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 px-5 py-3.5 text-white shadow-lg">
        <button
          onClick={handleExit}
          className="flex items-center gap-2 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Salir de la Sala
        </button>

        <div className="flex items-center gap-3">
          <span className="rounded-lg border border-purple-500/30 bg-purple-600/30 px-2.5 py-1 text-xs font-extrabold text-purple-300">
            MODO IMITACIÓN
          </span>
          <span className="text-sm font-bold text-slate-200">
            Sala Privada: <strong className="font-mono text-amber-400">{roomCode}</strong>
          </span>
        </div>

        <button
          onClick={handleCopyInvite}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copiedCode ? '¡Enlace copiado!' : 'Invitar amigos'}
        </button>
      </header>

      {(uploadError || roomError) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
        >
          {uploadError || roomError}
        </div>
      )}

      {/* ===================================================================== */}
      {/* FASE 1: LOBBY DE SALA Y BANCO DE AUDIOS                               */}
      {/* ===================================================================== */}
      {phase === 'lobby' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Columna Izquierda: Jugadores y Permisos del Anfitrión */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-md">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-stone-800">
                  <Users className="h-5 w-5 text-purple-600" />
                  Participantes ({players.length})
                </h2>
                <button
                  type="button"
                  disabled={!amIHost}
                  onClick={handleAddDemoBots}
                  className="flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-[11px] font-bold text-stone-600 hover:bg-stone-200 disabled:opacity-50"
                >
                  <Bot className="h-3.5 w-3.5" />
                  Simular invitados
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl border border-stone-100 bg-stone-50 px-3.5 py-2"
                  >
                    <div className="flex items-center gap-3">
                      <AvatarRenderer config={p.avatar} crop="bust" size={44} />
                      <div>
                        <p className="text-sm font-bold text-stone-800">{p.name}</p>
                        <p className="text-[11px] font-semibold text-stone-400">
                          {p.isHost ? 'Anfitrión de la sala' : 'Invitado'}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      Listo
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Panel de Configuración y Permisos del Anfitrión */}
            <div className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-stone-700">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Reglas de la Sala
                </h3>
                <span className="text-[11px] font-semibold text-stone-500">
                  {amIHost ? 'Eres el anfitrión' : 'Invitado'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-stone-50 p-3.5">
                <div className="pr-3">
                  <p className="text-sm font-bold text-stone-800">
                    Permitir audios de invitados
                  </p>
                  <p className="text-xs text-stone-500">
                    Si está activo, todos pueden subir audios; si no, solo el anfitrión.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!amIHost}
                  onClick={() => {
                    const nextAllowGuestUploads = !allowGuestUploads;
                    setAllowGuestUploads(nextAllowGuestUploads);
                    broadcastEvent('ROOM_SETTINGS_UPDATED', {
                      allowGuestUploads: nextAllowGuestUploads,
                      totalRounds,
                    });
                  }}
                  className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
                    allowGuestUploads ? 'bg-purple-600' : 'bg-stone-300'
                  } ${!amIHost ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <div
                    className={`h-5 w-5 rounded-full bg-white transition-transform ${
                      allowGuestUploads ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-stone-50 p-3.5">
                <span className="text-sm font-bold text-stone-800">Cantidad de rondas</span>
                <div className="flex gap-1.5">
                  {[2, 3, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      disabled={!amIHost}
                      onClick={() => {
                        setTotalRounds(num);
                        broadcastEvent('ROOM_SETTINGS_UPDATED', {
                          allowGuestUploads,
                          totalRounds: num,
                        });
                      }}
                      className={`h-8 w-8 rounded-lg text-xs font-extrabold ${
                        totalRounds === num
                          ? 'bg-purple-600 text-white'
                          : 'border border-stone-200 bg-white text-stone-600'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Banco de Audios de Referencia */}
          <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-md lg:col-span-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-stone-800">
                    Banco de Audios de Referencia ({audioPool.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Cada jugador recibirá un audio distinto y grabará exactamente durante los segundos que dure ese audio.
                  </p>
                </div>

                {amIHost && (
                  <button
                    type="button"
                    onClick={handleLoadDefaultPack}
                    className="flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-extrabold text-purple-800 transition-colors hover:bg-purple-100"
                  >
                    <PackagePlus className="h-4 w-4" />
                    Cargar paquete predeterminado
                  </button>
                )}
              </div>

              {/* Zona para subir o grabar audio */}
              {canUploadAudio ? (
                <div className="space-y-3 rounded-2xl border border-purple-200 bg-purple-50/50 p-4">
                  <input
                    type="text"
                    value={newAudioTitle}
                    onChange={(e) => setNewAudioTitle(e.target.value)}
                    placeholder="Nombre o pista del audio (ej. 'Risa malvada', 'Frase de película')..."
                    className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 placeholder-stone-400 focus:border-purple-500 focus:outline-none"
                  />

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-purple-300 bg-white px-4 py-2.5 text-xs font-bold text-purple-800 shadow-sm hover:bg-purple-100/60">
                      <Upload className="h-4 w-4" />
                      Subir archivo de audio
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={handleUploadReferenceFile}
                        className="sr-only"
                      />
                    </label>

                    {!lobbyRecorder.isRecording ? (
                      <button
                        type="button"
                        onClick={() => lobbyRecorder.startRecording(12)}
                        className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-purple-700"
                      >
                        <Mic className="h-4 w-4" />
                        Grabar audio propio
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={lobbyRecorder.stopRecording}
                        className="flex animate-pulse items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white"
                      >
                        <Square className="h-4 w-4 fill-white" />
                        Guardar ({lobbyRecorder.remainingSec.toFixed(1)}s)
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800">
                  <Lock className="h-5 w-5 shrink-0 text-amber-600" />
                  El anfitrión ha restringido la subida de audios. Solo él puede agregar audios en esta sala.
                </div>
              )}

              {/* Lista de audios cargados */}
              <div className="max-h-[270px] space-y-2 overflow-y-auto pr-1">
                {audioPool.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-stone-200 py-10 text-center text-xs font-medium text-stone-400">
                    No hay audios en la sala. Haz clic en "Cargar paquete predeterminado" o sube uno propio.
                  </div>
                ) : (
                  audioPool.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-stone-800">{item.title}</p>
                        <p className="text-[11px] text-stone-500">
                          {item.isPreset ? 'Paquete predeterminado' : `Subido por: ${item.ownerName}`}
                        </p>
                      </div>
                      <audio controls src={item.url} className="h-8 w-44" />
                      {(amIHost || item.ownerId === currentPlayer.playerId) && (
                        <button
                          type="button"
                          onClick={() => {
                            setAudioPool((prev) => prev.filter((a) => a.id !== item.id));
                            broadcastEvent('REMOVE_REFERENCE_AUDIO', { audioId: item.id });
                          }}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-stone-100 pt-4">
              <button
                type="button"
                disabled={!amIHost || audioPool.length === 0}
                onClick={handleStartMatch}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-lg transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                <Sparkles className="h-4 w-4" />
                Comenzar Partida ({totalRounds} rondas)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FASE 2: ACTUACIÓN EN EL ESCENARIO (DURACIÓN EXACTA DEL AUDIO)         */}
      {/* ===================================================================== */}
      {phase === 'performing' && assignedAudio && (
        <div className="space-y-6">
          <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-6 py-3 shadow-sm">
            <span className="text-sm font-extrabold text-purple-700">
              Ronda {currentRound} de {totalRounds}
            </span>
            <span className="rounded-full bg-amber-100 px-3.5 py-1 text-xs font-extrabold text-amber-900">
              Tus puntos acumulados: {players.find((p) => p.id === currentPlayer.playerId)?.score || 0} pts
            </span>
          </div>

          {/* Escenario con Avatar y Micrófono */}
          <div className="relative overflow-hidden rounded-3xl border-4 border-slate-800 bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 shadow-2xl">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-rose-950 via-rose-900/80 to-transparent sm:w-28" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-rose-950 via-rose-900/80 to-transparent sm:w-28" />
            <div
              className="pointer-events-none absolute left-1/2 top-0 h-full w-[420px] -translate-x-1/2 opacity-40"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 15%, rgba(253, 224, 71, 0.45) 0%, rgba(253, 224, 71, 0.08) 55%, transparent 75%)',
              }}
            />

            <div className="relative z-10 flex justify-center pt-5">
              <div
                className={`rounded-lg border-2 px-4 py-1 text-xs font-black tracking-[0.25em] ${
                  stageRecorder.isRecording
                    ? 'border-red-400 bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.8)]'
                    : 'border-slate-700 bg-slate-900/80 text-slate-400'
                }`}
              >
                {stageRecorder.isRecording
                  ? `GRABANDO (${stageRecorder.remainingSec.toFixed(1)}s)`
                  : 'EN ESCENA'}
              </div>
            </div>

            <div className="relative z-10 flex h-[360px] flex-col items-center justify-end pb-8">
              <div className="mb-1 rounded-full border border-white/15 bg-black/50 px-4 py-1 text-xs font-bold text-white">
                {currentPlayer.name}
              </div>

              <div className="relative flex items-end justify-center">
                <AvatarRenderer
                  config={currentPlayer.avatar}
                  isTalking={stageRecorder.isSpeaking}
                  crop="full"
                  size={200}
                />
                <div className="absolute bottom-1 z-20 translate-y-1">
                  <MicrophoneStand
                    isActive={stageRecorder.isRecording}
                    isSpeaking={stageRecorder.isSpeaking}
                    volume={stageRecorder.volume}
                  />
                </div>
              </div>
            </div>

            <div className="h-10 w-full border-t-2 border-amber-700/50 bg-gradient-to-b from-amber-950 to-stone-950" />
          </div>

          {/* Panel de Audio Asignado y Grabación Sincronizada */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3 rounded-3xl border border-stone-200 bg-white p-6 shadow-md">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-800">
                  Paso 1 · Escucha tu audio asignado
                </span>
                <span className="flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 font-mono text-xs font-extrabold text-stone-700">
                  <Clock className="h-3.5 w-3.5 text-purple-600" />
                  Duración: {assignedDurationSec.toFixed(1)}s
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-stone-800">
                "{assignedAudio.title}"
              </h3>
              <p className="text-xs text-stone-500">
                Original de <strong>{assignedAudio.ownerName}</strong>. Tendrás exactamente{' '}
                <strong>{assignedDurationSec.toFixed(1)} segundos</strong> para imitarlo.
              </p>
              <audio controls src={assignedAudio.url} className="h-10 w-full" />
            </div>

            <div className="flex flex-col justify-between space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-md">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-block rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                    Paso 2 · Imita en una sola toma
                  </span>
                  <span className="font-mono text-xs font-extrabold text-rose-600">
                    {stageRecorder.elapsedSec.toFixed(1)}s / {assignedDurationSec.toFixed(1)}s
                  </span>
                </div>

                {/* Barra de progreso sincronizada con la duración exacta del audio */}
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full rounded-full transition-all duration-75 ${
                      stageRecorder.isRecording ? 'bg-rose-600' : 'bg-stone-300'
                    }`}
                    style={{ width: `${stageRecorder.progressPercent}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-stone-500">
                  La grabación se detendrá automáticamente al cumplir los{' '}
                  <strong>{assignedDurationSec.toFixed(1)}s</strong> del audio original.
                </p>
              </div>

              {isAnalyzing ? (
                <div className="animate-pulse rounded-2xl bg-indigo-50 py-4 text-center text-sm font-extrabold text-indigo-800">
                  Analizando tono, ritmo y forma de onda...
                </div>
              ) : !stageRecorder.isRecording ? (
                <button
                  type="button"
                  disabled={hasRecordedTake}
                  onClick={handleStartSingleTake}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-rose-700 disabled:bg-stone-300"
                >
                  <Mic className="h-4 w-4" />
                  Grabar Imitación ({assignedDurationSec.toFixed(1)}s · 1 toma)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stageRecorder.stopRecording}
                  className="flex w-full animate-pulse items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-extrabold text-white shadow-md"
                >
                  <Square className="h-4 w-4 fill-red-500 text-red-500" />
                  Finalizar toma ({stageRecorder.remainingSec.toFixed(1)}s restantes)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FASE 3: RESULTADO ACÚSTICO DE LA RONDA Y TABLA ACUMULADA              */}
      {/* ===================================================================== */}
      {phase === 'roundResult' && lastEvaluation && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-lg lg:col-span-7">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-purple-600">
                  Evaluación de la Ronda {currentRound}
                </span>
                <h2 className="text-2xl font-extrabold text-stone-800">
                  +{lastEvaluation.totalPoints} puntos
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <AvatarRenderer
                  config={currentPlayer.avatar}
                  isTalking={isPlayingResultImit}
                  crop="bust"
                  size={68}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-stone-700">
                  <span className="flex items-center gap-1.5">
                    <Music className="h-4 w-4 text-purple-600" />
                    Tono y Entonación
                  </span>
                  <span>{lastEvaluation.toneScore}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-purple-600 transition-all duration-500"
                    style={{ width: `${lastEvaluation.toneScore}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-stone-700">
                  <span className="flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-emerald-600" />
                    Ritmo y Cadencia
                  </span>
                  <span>{lastEvaluation.rhythmScore}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${lastEvaluation.rhythmScore}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-stone-700">
                  <span className="flex items-center gap-1.5">
                    <Waves className="h-4 w-4 text-amber-500" />
                    Forma de Onda
                  </span>
                  <span>{lastEvaluation.waveformScore}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-500"
                    style={{ width: `${lastEvaluation.waveformScore}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 rounded-2xl bg-stone-50 p-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase text-stone-500">
                  Audio Original
                </p>
                <audio controls src={lastEvaluation.originalAudio.url} className="h-9 w-full" />
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase text-purple-700">
                  Tu Imitación
                </p>
                <audio
                  ref={resultImitAudioRef}
                  controls
                  src={lastEvaluation.imitationUrl}
                  className="h-9 w-full"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!amIHost) return;
                if (currentRound < totalRounds) {
                  startRound(currentRound + 1);
                } else {
                  handleFinishMatch();
                }
              }}
              disabled={!amIHost}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-extrabold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {!amIHost ? (
                'Esperando al anfitrión para continuar'
              ) : currentRound < totalRounds ? (
                <>
                  Siguiente Ronda ({currentRound + 1} de {totalRounds})
                  <ChevronRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <Trophy className="h-4 w-4 text-amber-400" />
                  Ver Ganador Final
                </>
              )}
            </button>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-lg lg:col-span-5">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-stone-800">
              <Trophy className="h-5 w-5 text-amber-500" />
              Tabla Acumulada
            </h3>
            <p className="text-xs text-stone-500">Los puntos se suman ronda tras ronda.</p>

            <div className="mt-4 space-y-2.5">
              {sortedLeaderboard.map((player, index) => (
                <div
                  key={player.id}
                  className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 ${
                    index === 0
                      ? 'border-amber-300 bg-amber-50/70'
                      : 'border-stone-100 bg-stone-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-black text-white">
                      {index + 1}
                    </span>
                    <AvatarRenderer config={player.avatar} crop="bust" size={42} />
                    <span className="text-sm font-bold text-stone-800">{player.name}</span>
                  </div>
                  <span className="font-mono text-sm font-black text-purple-700">
                    {player.score} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FASE 4: PODIO FINAL (FALLBACK SI NO SE PASA onGameEnd)                */}
      {/* ===================================================================== */}
      {phase === 'finalPodium' && (
        <div className="rounded-3xl border border-stone-200 bg-gradient-to-b from-slate-900 to-indigo-950 p-8 text-center text-white shadow-2xl">
          <Trophy className="mx-auto h-12 w-12 text-amber-400" />
          <h2 className="mt-2 text-3xl font-black tracking-tight">
            ¡Ganador: {sortedLeaderboard[0]?.name}!
          </h2>
          <p className="mt-1 text-sm text-indigo-200">
            Puntaje total acumulado tras {totalRounds} rondas:{' '}
            <strong className="text-amber-300">{sortedLeaderboard[0]?.score} puntos</strong>
          </p>

          <div className="my-6 flex justify-center">
            <AvatarRenderer
              config={sortedLeaderboard[0]?.avatar}
              isTalking={true}
              crop="full"
              size={180}
            />
          </div>

          <div className="mx-auto max-w-md space-y-2 text-left">
            {sortedLeaderboard.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-2.5 text-sm"
              >
                <span>
                  <strong>#{idx + 1}</strong> {p.name}
                </span>
                <span className="font-mono font-bold text-amber-300">{p.score} pts</span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-center gap-3">
            <button
              type="button"
              disabled={!amIHost}
              onClick={() => {
                setPhase('lobby');
                broadcastEvent('RETURN_TO_LOBBY');
              }}
              className="rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Volver a la Sala (Jugar otra vez)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}