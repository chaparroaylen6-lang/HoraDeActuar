// src/components/stage/ImitationGameRoom.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  RotateCcw,
  Check,
  Volume2,
  Sparkles,
  Trophy,
  Clock,
  Send,
  ArrowRight,
  RefreshCw,
  Award,
  AlertCircle,
} from 'lucide-react';
import {
  REACTION_OPTIONS,
  pickSharedRoundChallenge,
  uploadImitationTake,
  cleanupImitationRoomStorage,
  computeRoundResults,
} from '../../utils/imitationGameLogic';
import { getAudioDurationSec } from '../../utils/defaultAudios';
import '../../styles/imitationMode.css';

/**
 * Renderiza el avatar del jugador de forma segura tanto si es un objeto
 * personalizado de Hora de Actuar como si es una URL o iniciales.
 */
function SafePlayerAvatar({ avatar, name = 'Jugador', size = 'md' }) {
  const initials = (name || 'J').slice(0, 2).toUpperCase();

  if (typeof avatar === 'string' && avatar.trim()) {
    return (
      <div className={`mimic-avatar mimic-avatar--${size}`}>
        <img src={avatar} alt={name} />
      </div>
    );
  }

  if (avatar && typeof avatar === 'object') {
    const bg = avatar.bgColor || avatar.backgroundColor || '#6BBBF6';
    const skin = avatar.skinColor || avatar.skin || '#F8C8A0';
    const hair = avatar.hairColor || '#2B1B4D';
    const shirt = avatar.shirtColor || avatar.topColor || '#BC4AC6';

    return (
      <div
        className={`mimic-avatar mimic-avatar--${size}`}
        style={{ background: bg }}
      >
        <svg viewBox="0 0 80 80" className="h-full w-full">
          {/* Pelo trasero */}
          <circle cx="40" cy="34" r="21" fill={hair} />
          {/* Cuerpo / Remera */}
          <path d="M16 78 C16 58, 64 58, 64 78 Z" fill={shirt} />
          {/* Cabeza */}
          <circle cx="40" cy="37" r="16" fill={skin} />
          {/* Flequillo */}
          <path
            d="M24 33 C26 19, 54 19, 56 33 C50 26, 30 26, 24 33 Z"
            fill={hair}
          />
          {/* Ojos */}
          <circle cx="34" cy="37" r="2.3" fill="#150C34" />
          <circle cx="46" cy="37" r="2.3" fill="#150C34" />
          {/* Sonrisa */}
          <path
            d="M35 43 Q40 48 45 43"
            stroke="#150C34"
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className={`mimic-avatar mimic-avatar--${size} mimic-avatar--fallback`}>
      <span>{initials}</span>
    </div>
  );
}

function formatRoundTimer(totalSec) {
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function ImitationGameRoom({
  roomCode,
  players = [],
  currentPlayer,
  localPlayerId,
  amIHost = false,
  settings = {},
  initialAudios = [],
  soundCatalog = [],
  broadcastEvent,
  lastEvent,
  onGameEnd,
  onLeaveRoom,
}) {
  const catalog = useMemo(
    () => (soundCatalog.length > 0 ? soundCatalog : initialAudios),
    [soundCatalog, initialAudios]
  );

  const totalRounds = Math.max(1, Number(settings.totalRounds) || 4);
  const votingEnabled = settings.votingEnabled !== false;

  // Fases de cada ronda: 'RECORDING' | 'PLAYBACK' | 'VOTING' | 'RESULTS' | 'SUMMARY'
  const [phase, setPhase] = useState('RECORDING');
  const [roundIndex, setRoundIndex] = useState(0);
  const [challenge, setChallenge] = useState(null);
  const [challengeDuration, setChallengeDuration] = useState(8);
  const [usedAudioIds, setUsedAudioIds] = useState([]);
  const [roundEndsAt, setRoundEndsAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(60);

  // Estados en vivo de los jugadores en la ronda
  // { [playerId]: 'pending' | 'recording' | 'confirmed' }
  const [playerStatuses, setPlayerStatuses] = useState({});
  // { [playerId]: { playerId, playerName, playerAvatar, audioUrl, duration, skipped } }
  const [submissions, setSubmissions] = useState({});

  // Grabación local del jugador
  const [micPermission, setMicPermission] = useState('idle'); // 'idle' | 'ready' | 'denied'
  const [micError, setMicError] = useState('');
  const [isRecordingLocal, setIsRecordingLocal] = useState(false);
  const [micVolume, setMicVolume] = useState(0);
  const [localTakeBlob, setLocalTakeBlob] = useState(null);
  const [localTakeUrl, setLocalTakeUrl] = useState('');
  const [isPlayingReference, setIsPlayingReference] = useState(false);
  const [isPlayingLocalTake, setIsPlayingLocalTake] = useState(false);
  const [isSubmittingTake, setIsSubmittingTake] = useState(false);
  const [hasConfirmedTake, setHasConfirmedTake] = useState(false);

  // Fase de reproducción grupal ('PLAYBACK')
  const [playbackQueue, setPlaybackQueue] = useState([]);
  const [currentPlaybackIndex, setCurrentPlaybackIndex] = useState(0);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [reactions, setReactions] = useState([]);
  const [floatingBubbles, setFloatingBubbles] = useState([]);
  const [miniMessage, setMiniMessage] = useState('');

  // Fase de votación y resultados
  const [votes, setVotes] = useState({}); // { [voterId]: targetPlayerId }
  const [votingEndsAt, setVotingEndsAt] = useState(null);
  const [votingSecondsLeft, setVotingSecondsLeft] = useState(15);
  const [roundResults, setRoundResults] = useState([]);
  const [replayingResultPlayerId, setReplayingResultPlayerId] = useState(null);

  // Acumulado de toda la partida
  const [totalScores, setTotalScores] = useState({});
  const [matchHistory, setMatchHistory] = useState([]);
  const uploadedPathsRef = useRef([]);

  // Refs de audio y control
  const refAudioRef = useRef(null);
  const localPreviewAudioRef = useRef(null);
  const groupAudioRef = useRef(null);
  const resultPreviewAudioRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const analyserAnimRef = useRef(null);
  const audioCtxRef = useRef(null);
  const processedEventRef = useRef(null);
  const autoAdvanceTimerRef = useRef(null);
  const hasBootstrappedRef = useRef(false);

  const stopAllAudios = useCallback(() => {
    [refAudioRef, localPreviewAudioRef, groupAudioRef, resultPreviewAudioRef].forEach(
      (ref) => {
        if (ref.current) {
          ref.current.pause();
          ref.current.currentTime = 0;
        }
      }
    );
    setIsPlayingReference(false);
    setIsPlayingLocalTake(false);
    setReplayingResultPlayerId(null);
  }, []);

  // Limpieza al desmontar
  useEffect(() => {
    return () => {
      stopAllAudios();
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      if (analyserAnimRef.current) cancelAnimationFrame(analyserAnimRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
      cleanupImitationRoomStorage(uploadedPathsRef.current);
    };
  }, [stopAllAudios]);

  // Reiniciar estado local para una ronda nueva
  const resetLocalRoundState = useCallback(
    (nextRoundIdx, nextChallenge, durationSec, endsAt, updatedUsedIds) => {
      stopAllAudios();
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);

      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }

      setRoundIndex(nextRoundIdx);
      setChallenge(nextChallenge);
      setChallengeDuration(durationSec);
      setUsedAudioIds(updatedUsedIds);
      setRoundEndsAt(endsAt);
      setPhase('RECORDING');

      setPlayerStatuses({});
      setSubmissions({});
      setLocalTakeBlob(null);
      setLocalTakeUrl((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return '';
      });
      setIsRecordingLocal(false);
      setIsSubmittingTake(false);
      setHasConfirmedTake(false);

      setPlaybackQueue([]);
      setCurrentPlaybackIndex(0);
      setPlaybackProgress(0);
      setReactions([]);
      setFloatingBubbles([]);
      setMiniMessage('');

      setVotes({});
      setVotingEndsAt(null);
      setRoundResults([]);
    },
    [stopAllAudios]
  );

  // El anfitrión inicia una ronda y envía el MISMO desafío a todos
  const startNewRoundAsHost = useCallback(
    async (targetRoundIndex, currentUsedIds = []) => {
      const chosen = pickSharedRoundChallenge(catalog, currentUsedIds);
      if (!chosen) return;

      const realDuration = await getAudioDurationSec(chosen.url);
      const configuredSeconds = Math.max(60, Number(settings.recordSeconds) || 60);
      const roundDuration = Math.max(
        configuredSeconds,
        Math.ceil(realDuration) + 15
      );
      const endsAt = Date.now() + roundDuration * 1000;
      const nextUsed = [...currentUsedIds, chosen.id];

      resetLocalRoundState(
        targetRoundIndex,
        chosen,
        realDuration,
        endsAt,
        nextUsed
      );

      broadcastEvent('IMITATION_ROUND_START', {
        roundIndex: targetRoundIndex,
        totalRounds,
        challenge: chosen,
        challengeDuration: realDuration,
        roundEndsAt: endsAt,
        usedAudioIds: nextUsed,
      });
    },
    [catalog, settings.recordSeconds, totalRounds, resetLocalRoundState, broadcastEvent]
  );

  // Arranque inicial de la partida
  useEffect(() => {
    if (hasBootstrappedRef.current) return;
    hasBootstrappedRef.current = true;

    if (amIHost) {
      startNewRoundAsHost(0, []);
    } else {
      broadcastEvent('IMITATION_REQUEST_STATE', {
        requesterId: localPlayerId,
      });
    }
  }, [amIHost, startNewRoundAsHost, broadcastEvent, localPlayerId]);

  // Disparar burbuja flotante animada cuando entra una reacción
  const spawnFloatingBubble = useCallback((reactionItem) => {
    const bubbleId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const leftOffset = 15 + Math.floor(Math.random() * 65);
    setFloatingBubbles((prev) => [
      ...prev.slice(-14),
      { ...reactionItem, bubbleId, leftOffset },
    ]);
    setTimeout(() => {
      setFloatingBubbles((prev) => prev.filter((b) => b.bubbleId !== bubbleId));
    }, 2600);
  }, []);

  // Escuchar eventos en tiempo real de la sala
  useEffect(() => {
    if (!lastEvent || processedEventRef.current === lastEvent.receivedAt) return;
    processedEventRef.current = lastEvent.receivedAt;

    const { type, data } = lastEvent;

    if (type === 'IMITATION_REQUEST_STATE' && amIHost && challenge) {
      broadcastEvent('IMITATION_SYNC_STATE', {
        targetId: data?.requesterId,
        phase,
        roundIndex,
        challenge,
        challengeDuration,
        roundEndsAt,
        usedAudioIds,
        playerStatuses,
        submissions,
        playbackQueue,
        currentPlaybackIndex,
        reactions,
        votes,
        votingEndsAt,
        roundResults,
        totalScores,
        matchHistory,
      });
    }

    if (type === 'IMITATION_SYNC_STATE' && data) {
      if (data.targetId && data.targetId !== localPlayerId) return;
      setPhase(data.phase || 'RECORDING');
      setRoundIndex(data.roundIndex ?? 0);
      if (data.challenge) setChallenge(data.challenge);
      if (data.challengeDuration) setChallengeDuration(data.challengeDuration);
      if (data.roundEndsAt) setRoundEndsAt(data.roundEndsAt);
      if (data.usedAudioIds) setUsedAudioIds(data.usedAudioIds);
      if (data.playerStatuses) setPlayerStatuses(data.playerStatuses);
      if (data.submissions) setSubmissions(data.submissions);
      if (data.playbackQueue) setPlaybackQueue(data.playbackQueue);
      if (typeof data.currentPlaybackIndex === 'number') {
        setCurrentPlaybackIndex(data.currentPlaybackIndex);
      }
      if (data.reactions) setReactions(data.reactions);
      if (data.votes) setVotes(data.votes);
      if (data.votingEndsAt) setVotingEndsAt(data.votingEndsAt);
      if (data.roundResults) setRoundResults(data.roundResults);
      if (data.totalScores) setTotalScores(data.totalScores);
      if (data.matchHistory) setMatchHistory(data.matchHistory);
    }

    if (type === 'IMITATION_ROUND_START' && data?.challenge) {
      resetLocalRoundState(
        data.roundIndex ?? 0,
        data.challenge,
        data.challengeDuration || 8,
        data.roundEndsAt,
        data.usedAudioIds || []
      );
    }

    if (type === 'IMITATION_PLAYER_STATUS' && data?.playerId) {
      setPlayerStatuses((prev) => ({
        ...prev,
        [data.playerId]: data.status,
      }));
    }

    if (type === 'IMITATION_SUBMIT_TAKE' && data?.submission) {
      const sub = data.submission;
      if (sub.roundIndex !== roundIndex) return;
      setSubmissions((prev) => ({
        ...prev,
        [sub.playerId]: sub,
      }));
      setPlayerStatuses((prev) => ({
        ...prev,
        [sub.playerId]: 'confirmed',
      }));
    }

    if (type === 'IMITATION_START_PLAYBACK' && data?.queue) {
      stopAllAudios();
      setPlaybackQueue(data.queue);
      setCurrentPlaybackIndex(0);
      setPlaybackProgress(0);
      setPhase('PLAYBACK');
    }

    if (type === 'IMITATION_PLAY_ITEM' && typeof data?.itemIndex === 'number') {
      setCurrentPlaybackIndex(data.itemIndex);
      setPlaybackProgress(0);
    }

    if (type === 'IMITATION_REACTION' && data?.reaction) {
      setReactions((prev) => [...prev, data.reaction]);
      spawnFloatingBubble(data.reaction);
    }

    if (type === 'IMITATION_START_VOTING' && data) {
      stopAllAudios();
      setVotes({});
      setVotingEndsAt(data.votingEndsAt);
      setPhase('VOTING');
    }

    if (type === 'IMITATION_CAST_VOTE' && data?.voterId && data?.targetPlayerId) {
      setVotes((prev) => ({
        ...prev,
        [data.voterId]: data.targetPlayerId,
      }));
    }

    if (type === 'IMITATION_REVEAL_RESULTS' && data?.results) {
      stopAllAudios();
      setRoundResults(data.results);
      if (data.totalScores) setTotalScores(data.totalScores);
      if (data.matchHistory) setMatchHistory(data.matchHistory);
      setPhase('RESULTS');
    }

    if (type === 'IMITATION_MATCH_SUMMARY' && data) {
      stopAllAudios();
      if (data.totalScores) setTotalScores(data.totalScores);
      if (data.matchHistory) setMatchHistory(data.matchHistory);
      setPhase('SUMMARY');
    }
  }, [
    lastEvent,
    amIHost,
    challenge,
    phase,
    roundIndex,
    challengeDuration,
    roundEndsAt,
    usedAudioIds,
    playerStatuses,
    submissions,
    playbackQueue,
    currentPlaybackIndex,
    reactions,
    votes,
    votingEndsAt,
    roundResults,
    totalScores,
    matchHistory,
    localPlayerId,
    broadcastEvent,
    resetLocalRoundState,
    stopAllAudios,
    spawnFloatingBubble,
  ]);

  // ==========================================================================
  // FASE 1: CONTROLES DE ESCUCHA Y GRABACIÓN DE IMITACIÓN
  // ==========================================================================
  const handleToggleReferenceAudio = () => {
    const audio = refAudioRef.current;
    if (!audio || !challenge?.url) return;

    if (isPlayingReference) {
      audio.pause();
      audio.currentTime = 0;
      setIsPlayingReference(false);
    } else {
      if (localPreviewAudioRef.current) {
        localPreviewAudioRef.current.pause();
        setIsPlayingLocalTake(false);
      }
      audio.currentTime = 0;
      audio
        .play()
        .then(() => setIsPlayingReference(true))
        .catch(() => setIsPlayingReference(false));
    }
  };

  const startLocalRecording = async () => {
    if (hasConfirmedTake || isRecordingLocal) return;
    setMicError('');
    stopAllAudios();

    try {
      let stream = mediaStreamRef.current;
      if (!stream || !stream.active) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;
      }

      setMicPermission('ready');

      // Analizador de nivel de micrófono
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const source = audioCtxRef.current.createMediaStreamSource(stream);
      const analyser = audioCtxRef.current.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArr = new Uint8Array(analyser.frequencyBinCount);

      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArr);
        const avg = dataArr.reduce((sum, v) => sum + v, 0) / dataArr.length;
        setMicVolume(Math.min(100, Math.round((avg / 128) * 100)));
        analyserAnimRef.current = requestAnimationFrame(updateMeter);
      };
      updateMeter();

      recordedChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        if (analyserAnimRef.current) cancelAnimationFrame(analyserAnimRef.current);
        setMicVolume(0);
        setIsRecordingLocal(false);

        const blob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          setLocalTakeBlob(blob);
          setLocalTakeUrl((prev) => {
            if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
        }
      };

      recorder.start();
      setIsRecordingLocal(true);
      setPlayerStatuses((prev) => ({ ...prev, [localPlayerId]: 'recording' }));
      broadcastEvent('IMITATION_PLAYER_STATUS', {
        playerId: localPlayerId,
        status: 'recording',
      });
    } catch (err) {
      setMicPermission('denied');
      setMicError(
        err.name === 'NotAllowedError'
          ? 'Permiso de micrófono denegado. Habilitalo en el navegador para grabar.'
          : 'No se pudo acceder al micrófono.'
      );
    }
  };

  const stopLocalRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setPlayerStatuses((prev) => ({
      ...prev,
      [localPlayerId]: hasConfirmedTake ? 'confirmed' : 'pending',
    }));
    broadcastEvent('IMITATION_PLAYER_STATUS', {
      playerId: localPlayerId,
      status: hasConfirmedTake ? 'confirmed' : 'pending',
    });
  }, [localPlayerId, hasConfirmedTake, broadcastEvent]);

  const handleToggleLocalTakePreview = () => {
    const audio = localPreviewAudioRef.current;
    if (!audio || !localTakeUrl) return;

    if (isPlayingLocalTake) {
      audio.pause();
      audio.currentTime = 0;
      setIsPlayingLocalTake(false);
    } else {
      if (refAudioRef.current) {
        refAudioRef.current.pause();
        setIsPlayingReference(false);
      }
      audio.currentTime = 0;
      audio
        .play()
        .then(() => setIsPlayingLocalTake(true))
        .catch(() => setIsPlayingLocalTake(false));
    }
  };

  const handleConfirmImitation = useCallback(
    async (forcedBlob = null, skipped = false) => {
      if (hasConfirmedTake || isSubmittingTake) return;
      stopAllAudios();
      setIsSubmittingTake(true);

      const blobToSend = forcedBlob || localTakeBlob;
      let audioUrl = '';
      let duration = challengeDuration;

      if (blobToSend && !skipped) {
        const uploaded = await uploadImitationTake({
          blob: blobToSend,
          roomCode,
          roundIndex,
          playerId: localPlayerId,
        });
        audioUrl = uploaded?.audioUrl || '';
        if (uploaded?.storagePath) {
          uploadedPathsRef.current.push(uploaded.storagePath);
        }
        if (audioUrl) {
          duration = await getAudioDurationSec(audioUrl);
        }
      }

      const submission = {
        roundIndex,
        playerId: localPlayerId,
        playerName: currentPlayer.name,
        playerAvatar: currentPlayer.avatar,
        audioUrl,
        duration,
        skipped: skipped || !audioUrl,
      };

      setSubmissions((prev) => ({
        ...prev,
        [localPlayerId]: submission,
      }));
      setPlayerStatuses((prev) => ({
        ...prev,
        [localPlayerId]: 'confirmed',
      }));
      setHasConfirmedTake(true);
      setIsSubmittingTake(false);

      broadcastEvent('IMITATION_SUBMIT_TAKE', { submission });
    },
    [
      hasConfirmedTake,
      isSubmittingTake,
      stopAllAudios,
      localTakeBlob,
      challengeDuration,
      roomCode,
      roundIndex,
      localPlayerId,
      currentPlayer.name,
      currentPlayer.avatar,
      broadcastEvent,
    ]
  );

  // Temporizador de la fase de grabación + auto-envío al llegar a 0
  useEffect(() => {
    if (phase !== 'RECORDING' || !roundEndsAt) return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((roundEndsAt - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining === 0) {
        clearInterval(interval);
        if (!hasConfirmedTake && !isSubmittingTake) {
          if (mediaRecorderRef.current?.state === 'recording') {
            mediaRecorderRef.current.stop();
            setTimeout(() => {
              const lateBlob = new Blob(recordedChunksRef.current, {
                type: 'audio/webm',
              });
              handleConfirmImitation(
                lateBlob.size > 0 ? lateBlob : null,
                lateBlob.size === 0
              );
            }, 250);
          } else {
            handleConfirmImitation(localTakeBlob, !localTakeBlob);
          }
        }
      }
    }, 250);

    return () => clearInterval(interval);
  }, [
    phase,
    roundEndsAt,
    hasConfirmedTake,
    isSubmittingTake,
    localTakeBlob,
    handleConfirmImitation,
  ]);

  // El anfitrión detecta cuando TODOS los jugadores conectados confirmaron su imitación
  useEffect(() => {
    if (!amIHost || phase !== 'RECORDING' || players.length === 0) return;

    const allConnectedDone = players.every((p) => Boolean(submissions[p.id]));
    if (!allConnectedDone) return;

    // Construir cola ordenada determinista
    const orderedQueue = players.map((p) => {
      const sub = submissions[p.id];
      return {
        ...sub,
        playerName: p.name,
        playerAvatar: p.avatar,
      };
    });

    const timer = setTimeout(() => {
      stopAllAudios();
      setPlaybackQueue(orderedQueue);
      setCurrentPlaybackIndex(0);
      setPlaybackProgress(0);
      setPhase('PLAYBACK');
      broadcastEvent('IMITATION_START_PLAYBACK', { queue: orderedQueue });
    }, 700);

    return () => clearTimeout(timer);
  }, [amIHost, phase, players, submissions, stopAllAudios, broadcastEvent]);

  // ==========================================================================
  // FASE 2: REPRODUCCIÓN GRUPAL SECUENCIAL ("¡HORA DE LAS IMITACIONES!")
  // ==========================================================================
  const currentPlaybackItem = playbackQueue[currentPlaybackIndex] || null;

  const advancePlaybackOrFinish = useCallback(
    (completedIndex) => {
      if (!amIHost) return;
      const nextIdx = completedIndex + 1;

      if (nextIdx < playbackQueue.length) {
        setCurrentPlaybackIndex(nextIdx);
        setPlaybackProgress(0);
        broadcastEvent('IMITATION_PLAY_ITEM', { itemIndex: nextIdx });
      } else {
        // Terminaron todas las imitaciones -> Votación o Resultados
        const validCount = playbackQueue.filter((i) => !i.skipped && i.audioUrl).length;
        if (votingEnabled && players.length > 1 && validCount > 1) {
          const vEndsAt = Date.now() + 18000;
          setVotes({});
          setVotingEndsAt(vEndsAt);
          setPhase('VOTING');
          broadcastEvent('IMITATION_START_VOTING', { votingEndsAt: vEndsAt });
        } else {
          const results = computeRoundResults({
            submissions: playbackQueue,
            reactions,
            votes: {},
          });
          const nextTotals = { ...totalScores };
          results.forEach((r) => {
            nextTotals[r.playerId] = (nextTotals[r.playerId] || 0) + r.roundScore;
          });
          const nextHistory = [
            ...matchHistory,
            {
              roundIndex,
              challenge,
              results,
            },
          ];
          setRoundResults(results);
          setTotalScores(nextTotals);
          setMatchHistory(nextHistory);
          setPhase('RESULTS');
          broadcastEvent('IMITATION_REVEAL_RESULTS', {
            results,
            totalScores: nextTotals,
            matchHistory: nextHistory,
          });
        }
      }
    },
    [
      amIHost,
      playbackQueue,
      votingEnabled,
      players.length,
      reactions,
      totalScores,
      matchHistory,
      roundIndex,
      challenge,
      broadcastEvent,
    ]
  );

  // Reproducir automáticamente cada grabación en el turno correspondiente
  useEffect(() => {
    if (phase !== 'PLAYBACK' || !currentPlaybackItem) return;

    if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    setPlaybackProgress(0);

    // Si el jugador no grabó nada (skipped), mostrar tarjeta 2.5s y avanzar
    if (currentPlaybackItem.skipped || !currentPlaybackItem.audioUrl) {
      setPlaybackProgress(100);
      if (amIHost) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          advancePlaybackOrFinish(currentPlaybackIndex);
        }, 2500);
      }
      return;
    }

    const audio = groupAudioRef.current;
    if (!audio) return;

    audio.src = currentPlaybackItem.audioUrl;
    audio.currentTime = 0;

    const handleEnded = () => {
      setPlaybackProgress(100);
      if (amIHost) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          advancePlaybackOrFinish(currentPlaybackIndex);
        }, 1600);
      }
    };

    audio.onended = handleEnded;
    audio.play().catch(() => {
      // Si el navegador bloquea autoplay, el anfitrión igual avanza por tiempo
      if (amIHost) {
        const waitMs = Math.max(3000, (currentPlaybackItem.duration || 5) * 1000 + 1500);
        autoAdvanceTimerRef.current = setTimeout(() => {
          advancePlaybackOrFinish(currentPlaybackIndex);
        }, waitMs);
      }
    });

    // Respaldo de seguridad por si onended no dispara en algún dispositivo móvil
    if (amIHost) {
      const safetyMs = Math.max(5000, (currentPlaybackItem.duration || 8) * 1000 + 4000);
      const safetyTimer = setTimeout(() => {
        advancePlaybackOrFinish(currentPlaybackIndex);
      }, safetyMs);
      return () => {
        clearTimeout(safetyTimer);
        if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      };
    }

    return () => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    };
  }, [phase, currentPlaybackIndex, currentPlaybackItem, amIHost, advancePlaybackOrFinish]);

  const handleSendReaction = (option, customText = '') => {
    if (!currentPlaybackItem) return;
    const reaction = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      roundIndex,
      targetPlayerId: currentPlaybackItem.playerId,
      senderId: localPlayerId,
      senderName: currentPlayer.name,
      emoji: option?.emoji || '💬',
      label: option?.label || '',
      message: customText.trim().slice(0, 60),
    };

    setReactions((prev) => [...prev, reaction]);
    spawnFloatingBubble(reaction);
    broadcastEvent('IMITATION_REACTION', { reaction });
  };

  const handleSendMiniMessage = (e) => {
    e.preventDefault();
    if (!miniMessage.trim()) return;
    handleSendReaction(null, miniMessage);
    setMiniMessage('');
  };

  // ==========================================================================
  // FASE 3: VOTACIÓN OPCIONAL Y RESULTADOS DE RONDA
  // ==========================================================================
  const handleCastVote = (targetPlayerId) => {
    if (targetPlayerId === localPlayerId || votes[localPlayerId]) return;
    setVotes((prev) => ({
      ...prev,
      [localPlayerId]: targetPlayerId,
    }));
    broadcastEvent('IMITATION_CAST_VOTE', {
      voterId: localPlayerId,
      targetPlayerId,
    });
  };

  const finalizeRoundResultsAsHost = useCallback(() => {
    const results = computeRoundResults({
      submissions: playbackQueue,
      reactions,
      votes,
    });

    const nextTotals = { ...totalScores };
    results.forEach((r) => {
      nextTotals[r.playerId] = (nextTotals[r.playerId] || 0) + r.roundScore;
    });

    const nextHistory = [
      ...matchHistory,
      {
        roundIndex,
        challenge,
        results,
      },
    ];

    setRoundResults(results);
    setTotalScores(nextTotals);
    setMatchHistory(nextHistory);
    setPhase('RESULTS');

    broadcastEvent('IMITATION_REVEAL_RESULTS', {
      results,
      totalScores: nextTotals,
      matchHistory: nextHistory,
    });
  }, [
    playbackQueue,
    reactions,
    votes,
    totalScores,
    matchHistory,
    roundIndex,
    challenge,
    broadcastEvent,
  ]);

  useEffect(() => {
    if (phase !== 'VOTING' || !votingEndsAt) return;

    const timer = setInterval(() => {
      const rem = Math.max(0, Math.ceil((votingEndsAt - Date.now()) / 1000));
      setVotingSecondsLeft(rem);

      if (amIHost && rem === 0) {
        clearInterval(timer);
        finalizeRoundResultsAsHost();
      }
    }, 250);

    return () => clearInterval(timer);
  }, [phase, votingEndsAt, amIHost, finalizeRoundResultsAsHost]);

  // Si todos los jugadores conectados ya votaron, revelar resultados al instante
  useEffect(() => {
    if (!amIHost || phase !== 'VOTING' || players.length === 0) return;
    const allVoted = players.every((p) => Boolean(votes[p.id]));
    if (allVoted) {
      const t = setTimeout(() => finalizeRoundResultsAsHost(), 500);
      return () => clearTimeout(t);
    }
  }, [amIHost, phase, players, votes, finalizeRoundResultsAsHost]);

  const handleToggleResultReplay = (item) => {
    const audio = resultPreviewAudioRef.current;
    if (!audio || !item?.audioUrl) return;

    if (replayingResultPlayerId === item.playerId) {
      audio.pause();
      audio.currentTime = 0;
      setReplayingResultPlayerId(null);
    } else {
      audio.src = item.audioUrl;
      audio.currentTime = 0;
      audio
        .play()
        .then(() => setReplayingResultPlayerId(item.playerId))
        .catch(() => setReplayingResultPlayerId(null));
    }
  };

  const handleNextStepFromResults = () => {
    if (!amIHost) return;
    const nextRound = roundIndex + 1;
    if (nextRound < totalRounds) {
      startNewRoundAsHost(nextRound, usedAudioIds);
    } else {
      setPhase('SUMMARY');
      broadcastEvent('IMITATION_MATCH_SUMMARY', {
        totalScores,
        matchHistory,
      });
    }
  };

  const handleRestartFullMatch = () => {
    if (!amIHost) return;
    setTotalScores({});
    setMatchHistory([]);
    startNewRoundAsHost(0, []);
  };

  const handleGoToFinalPodium = () => {
    const updatedPlayers = players.map((p) => ({
      ...p,
      score: totalScores[p.id] || 0,
    }));

    // Buscar el clip con más puntaje de toda la partida para el podio
    let bestClip = null;
    let bestScore = -1;
    matchHistory.forEach((h) => {
      h.results.forEach((r) => {
        if (!r.skipped && r.audioUrl && r.roundScore > bestScore) {
          bestScore = r.roundScore;
          bestClip = {
            playerName: r.playerName,
            soundTitle: h.challenge?.title || 'Imitación épica',
            audioUrl: r.audioUrl,
          };
        }
      });
    });

    onGameEnd?.({
      players: updatedPlayers,
      scores: totalScores,
      bestClip,
    });
  };

  // ==========================================================================
  // RENDERIZADO POR FASES
  // ==========================================================================
  const currentItemReactions = useMemo(() => {
    if (!currentPlaybackItem) return [];
    return reactions.filter(
      (r) => r.targetPlayerId === currentPlaybackItem.playerId
    );
  }, [reactions, currentPlaybackItem]);

  return (
    <div className="mimic-stage-shell">
      {/* Elementos de audio ocultos controlados por React */}
      <audio
        ref={refAudioRef}
        src={challenge?.url || ''}
        onEnded={() => setIsPlayingReference(false)}
      />
      <audio
        ref={localPreviewAudioRef}
        src={localTakeUrl || ''}
        onEnded={() => setIsPlayingLocalTake(false)}
      />
      <audio
        ref={groupAudioRef}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration > 0) {
            setPlaybackProgress(Math.min(100, (el.currentTime / el.duration) * 100));
          }
        }}
      />
      <audio
        ref={resultPreviewAudioRef}
        onEnded={() => setReplayingResultPlayerId(null)}
      />

      {/* Cabecera superior con progreso de rondas */}
      <header className="mimic-topbar">
        <div className="mimic-round-pill">
          <Sparkles className="h-4 w-4 text-[#FFD166]" />
          <span>
            RONDA <strong>{roundIndex + 1}</strong> DE <strong>{totalRounds}</strong>
          </span>
        </div>

        <div className="mimic-room-badge">
          Sala <strong>{roomCode || 'LOCAL'}</strong>
        </div>

        {phase === 'RECORDING' && (
          <div
            className={`mimic-timer-pill ${secondsLeft <= 10 ? 'is-urgent' : ''}`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatRoundTimer(secondsLeft)}</span>
          </div>
        )}

        {onLeaveRoom && (
          <button
            type="button"
            className="mimic-btn-ghost mimic-btn-sm"
            onClick={onLeaveRoom}
          >
            Salir
          </button>
        )}
      </header>

      {/* ====================================================================
          1. FASE DE IMITACIÓN (TODOS ESCUCHAN EL MISMO AUDIO Y GRABAN)
         ==================================================================== */}
      {phase === 'RECORDING' && (
        <main className="mimic-main-container mimic-fade-in">
          {/* Tarjeta del desafío compartido */}
          <section
            className="mimic-challenge-card"
            style={{ '--challenge-accent': challenge?.color || '#6BBBF6' }}
          >
            <div className="mimic-challenge-illustration">
              <span>{challenge?.emoji || '🎙️'}</span>
            </div>

            <div className="mimic-challenge-info">
              <div className="mimic-challenge-tags">
                <span className="mimic-category-chip">
                  {challenge?.category || 'Desafío de voz'}
                </span>
                <span className="mimic-duration-chip">
                  ⏱ {challengeDuration.toFixed(1)}s
                </span>
              </div>

              <h1 className="mimic-challenge-title">
                {challenge?.title || 'Preparando audio...'}
              </h1>
              <p className="mimic-challenge-desc">
                {challenge?.description ||
                  'Escuchá el audio original y grabá tu mejor imitación.'}
              </p>

              <button
                type="button"
                className="mimic-btn-3d mimic-btn-blue"
                disabled={!challenge?.url}
                onClick={handleToggleReferenceAudio}
              >
                {isPlayingReference ? (
                  <>
                    <Pause className="h-5 w-5" /> Detener audio original
                  </>
                ) : (
                  <>
                    <Volume2 className="h-5 w-5" /> Escuchar audio original
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Cabina de grabación personal */}
          <section className="mimic-recorder-card">
            {micError && (
              <div className="mimic-alert-error">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{micError}</span>
              </div>
            )}

            {hasConfirmedTake ? (
              <div className="mimic-confirmed-box">
                <div className="mimic-confirmed-badge">
                  <Check className="h-6 w-6" />
                </div>
                <h3>¡Tu imitación quedó guardada!</h3>
                <p>
                  Esperando a que los demás terminen para escuchar todas las
                  versiones juntos...
                </p>
              </div>
            ) : (
              <>
                <div className="mimic-recorder-controls">
                  {!isRecordingLocal ? (
                    <button
                      type="button"
                      className="mimic-btn-3d mimic-btn-pink mimic-btn-record-big"
                      onClick={startLocalRecording}
                    >
                      <Mic className="h-6 w-6" />
                      <span>
                        {localTakeUrl ? 'Grabar de nuevo' : 'Grabar mi imitación'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="mimic-btn-3d mimic-btn-danger mimic-btn-record-big is-pulsing"
                      onClick={stopLocalRecording}
                    >
                      <Square className="h-6 w-6" />
                      <span>Detener grabación</span>
                    </button>
                  )}
                </div>

                {/* Indicador visual de grabación y volumen */}
                <div className="mimic-meter-wrapper">
                  <div className="mimic-meter-status">
                    {isRecordingLocal ? (
                      <span className="text-[#FF6B6B] font-black">
                        ● GRABANDO TU VOZ...
                      </span>
                    ) : localTakeUrl ? (
                      <span className="text-[#ADF1C6] font-bold">
                        ✓ Toma lista para escuchar o confirmar
                      </span>
                    ) : (
                      <span className="text-[#C1B3F1]">
                        {micPermission === 'ready'
                          ? 'Micrófono listo'
                          : 'Presioná grabar para activar tu micrófono'}
                      </span>
                    )}
                  </div>
                  <div className="mimic-meter-bar">
                    <div
                      className="mimic-meter-fill"
                      style={{ width: `${isRecordingLocal ? micVolume : 0}%` }}
                    />
                  </div>
                </div>

                {/* Escuchar toma propia y Confirmar */}
                {localTakeUrl && !isRecordingLocal && (
                  <div className="mimic-preview-actions">
                    <button
                      type="button"
                      className="mimic-btn-3d mimic-btn-lavender"
                      onClick={handleToggleLocalTakePreview}
                    >
                      {isPlayingLocalTake ? (
                        <>
                          <Pause className="h-4 w-4" /> Pausar mi voz
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" /> Escuchar mi grabación
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="mimic-btn-3d mimic-btn-lavender"
                      onClick={startLocalRecording}
                    >
                      <RotateCcw className="h-4 w-4" /> Repetir
                    </button>

                    <button
                      type="button"
                      className="mimic-btn-3d mimic-btn-mint"
                      disabled={isSubmittingTake}
                      onClick={() => handleConfirmImitation(localTakeBlob, false)}
                    >
                      <Check className="h-5 w-5" />
                      <span>
                        {isSubmittingTake
                          ? 'Guardando...'
                          : '¡Confirmar imitación!'}
                      </span>
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Estado de todos los participantes en vivo */}
          <section className="mimic-players-status-grid">
            {players.map((p) => {
              const status = submissions[p.id]
                ? 'confirmed'
                : playerStatuses[p.id] || 'pending';

              return (
                <div
                  key={p.id}
                  className={`mimic-player-status-card is-${status}`}
                >
                  <SafePlayerAvatar avatar={p.avatar} name={p.name} size="sm" />
                  <div className="mimic-player-status-meta">
                    <strong>{p.name}</strong>
                    <span className={`mimic-status-tag tag-${status}`}>
                      {status === 'confirmed'
                        ? '✅ Terminado'
                        : status === 'recording'
                        ? '🎙️ Grabando...'
                        : '⏳ Pendiente'}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>
        </main>
      )}

      {/* ====================================================================
          2. FASE DE REPRODUCCIÓN GRUPAL ("¡HORA DE LAS IMITACIONES!")
         ==================================================================== */}
      {phase === 'PLAYBACK' && currentPlaybackItem && (
        <main className="mimic-main-container mimic-fade-in">
          <div className="mimic-phase-banner">
            <h2>🎭 ¡Hora de las imitaciones!</h2>
            <p>
              Interpretación <strong>{currentPlaybackIndex + 1}</strong> de{' '}
              <strong>{playbackQueue.length}</strong> · Desafío:{' '}
              <strong>{challenge?.title}</strong>
            </p>
          </div>

          {/* Escenario principal del jugador que suena ahora */}
          <section className="mimic-spotlight-card">
            {/* Burbujas animadas de reacciones */}
            <div className="mimic-floating-layer" aria-hidden="true">
              {floatingBubbles.map((b) => (
                <div
                  key={b.bubbleId}
                  className="mimic-floating-bubble"
                  style={{ left: `${b.leftOffset}%` }}
                >
                  <span className="text-2xl">{b.emoji}</span>
                  {b.message && (
                    <span className="mimic-bubble-text">{b.message}</span>
                  )}
                  <small>{b.senderName}</small>
                </div>
              ))}
            </div>

            <div className="mimic-now-playing-badge">
              <Volume2 className="h-4 w-4 animate-bounce" />
              <span>SONANDO AHORA</span>
            </div>

            <SafePlayerAvatar
              avatar={currentPlaybackItem.playerAvatar}
              name={currentPlaybackItem.playerName}
              size="xl"
            />

            <h3 className="mimic-spotlight-name">
              {currentPlaybackItem.playerName}
            </h3>

            {currentPlaybackItem.skipped ? (
              <p className="mimic-skipped-note">
                🙊 No llegó a grabar a tiempo en esta ronda
              </p>
            ) : (
              <div className="mimic-playback-progress-box">
                <div className="mimic-playback-bar">
                  <div
                    className="mimic-playback-fill"
                    style={{ width: `${playbackProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Barra de reacciones divertidas y mini-mensajes */}
            <div className="mimic-reactions-dock">
              <div className="mimic-reaction-buttons">
                {REACTION_OPTIONS.map((opt) => {
                  const count = currentItemReactions.filter(
                    (r) => r.emoji === opt.emoji
                  ).length;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className="mimic-reaction-btn"
                      onClick={() => handleSendReaction(opt)}
                    >
                      <span className="text-xl">{opt.emoji}</span>
                      <span>{opt.label}</span>
                      {count > 0 && (
                        <strong className="mimic-reaction-count">{count}</strong>
                      )}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendMiniMessage}
                className="mimic-minimsg-form"
              >
                <input
                  type="text"
                  maxLength={60}
                  value={miniMessage}
                  onChange={(e) => setMiniMessage(e.target.value)}
                  placeholder="Mandá un comentario rápido..."
                />
                <button
                  type="submit"
                  className="mimic-btn-3d mimic-btn-blue mimic-btn-sm"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </section>

          {/* Cola de participantes (escuchados / actual / siguientes) */}
          <section className="mimic-queue-strip">
            {playbackQueue.map((item, idx) => {
              const state =
                idx < currentPlaybackIndex
                  ? 'heard'
                  : idx === currentPlaybackIndex
                  ? 'playing'
                  : 'upcoming';

              return (
                <div key={item.playerId} className={`mimic-queue-chip is-${state}`}>
                  <SafePlayerAvatar
                    avatar={item.playerAvatar}
                    name={item.playerName}
                    size="xs"
                  />
                  <span>{item.playerName}</span>
                  <small>
                    {state === 'heard'
                      ? '✓ Escuchado'
                      : state === 'playing'
                      ? '🔊 Sonando'
                      : 'En cola'}
                  </small>
                </div>
              );
            })}
          </section>
        </main>
      )}

      {/* ====================================================================
          3. FASE DE VOTACIÓN OPCIONAL
         ==================================================================== */}
      {phase === 'VOTING' && (
        <main className="mimic-main-container mimic-fade-in">
          <div className="mimic-phase-banner">
            <h2>🗳️ ¡Votá tu imitación favorita!</h2>
            <p>
              Elegí la interpretación que más te gustó (no podés votarte a vos
              mismo) · Tiempo restante: <strong>{votingSecondsLeft}s</strong>
            </p>
          </div>

          <div className="mimic-voting-grid">
            {playbackQueue.map((item) => {
              const isSelf = item.playerId === localPlayerId;
              const isVotedByMe = votes[localPlayerId] === item.playerId;
              const cannotVote = isSelf || item.skipped || Boolean(votes[localPlayerId]);

              return (
                <div
                  key={item.playerId}
                  className={`mimic-vote-card ${isVotedByMe ? 'is-voted' : ''}`}
                >
                  <SafePlayerAvatar
                    avatar={item.playerAvatar}
                    name={item.playerName}
                    size="md"
                  />
                  <strong>{item.playerName}</strong>

                  {!item.skipped && item.audioUrl && (
                    <button
                      type="button"
                      className="mimic-btn-ghost mimic-btn-sm"
                      onClick={() => handleToggleResultReplay(item)}
                    >
                      {replayingResultPlayerId === item.playerId ? (
                        <>
                          <Pause className="h-4 w-4" /> Pausar
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" /> Volver a oír
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    className={`mimic-btn-3d ${
                      isVotedByMe ? 'mimic-btn-mint' : 'mimic-btn-blue'
                    }`}
                    disabled={cannotVote}
                    onClick={() => handleCastVote(item.playerId)}
                  >
                    {isSelf
                      ? 'Tu imitación'
                      : isVotedByMe
                      ? '✅ ¡Votado!'
                      : item.skipped
                      ? 'Sin audio'
                      : '⭐ Votar'}
                  </button>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* ====================================================================
          4. RESULTADOS DE LA RONDA Y DISTINCIONES
         ==================================================================== */}
      {phase === 'RESULTS' && (
        <main className="mimic-main-container mimic-fade-in">
          <div className="mimic-phase-banner">
            <h2>✨ Resultados de la Ronda {roundIndex + 1}</h2>
            <p>
              Desafío: <strong>{challenge?.title}</strong>
            </p>
          </div>

          <div className="mimic-results-list">
            {roundResults.map((res, idx) => (
              <div
                key={res.playerId}
                className={`mimic-result-row ${idx === 0 ? 'is-round-winner' : ''}`}
              >
                <div className="mimic-result-rank">#{idx + 1}</div>
                <SafePlayerAvatar
                  avatar={res.playerAvatar}
                  name={res.playerName}
                  size="md"
                />

                <div className="mimic-result-body">
                  <div className="mimic-result-header">
                    <strong>{res.playerName}</strong>
                    <span className="mimic-points-badge">
                      +{res.roundScore} pts (Total: {totalScores[res.playerId] || res.roundScore})
                    </span>
                  </div>

                  {/* Distinciones divertidas */}
                  {res.awards?.length > 0 && (
                    <div className="mimic-awards-row">
                      {res.awards.map((aw) => (
                        <span key={aw.id} className="mimic-award-pill">
                          {aw.icon} {aw.title}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Reacciones y comentarios recibidos */}
                  <div className="mimic-result-stats">
                    <span>😂 {res.laughCount}</span>
                    <span>⭐ {res.starCount}</span>
                    <span>😭 {res.disasterCount}</span>
                    {votingEnabled && <span>🗳️ {res.votesReceived} votos</span>}
                  </div>

                  {res.messages?.length > 0 && (
                    <div className="mimic-result-messages">
                      {res.messages.map((m, i) => (
                        <span key={i} className="mimic-mini-quote">
                          “{m.text}” — <em>{m.senderName}</em>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {!res.skipped && res.audioUrl && (
                  <button
                    type="button"
                    className="mimic-btn-3d mimic-btn-lavender mimic-btn-sm"
                    onClick={() => handleToggleResultReplay(res)}
                  >
                    {replayingResultPlayerId === res.playerId ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="mimic-next-round-bar">
            {amIHost ? (
              <button
                type="button"
                className="mimic-btn-3d mimic-btn-mint mimic-btn-xl"
                onClick={handleNextStepFromResults}
              >
                {roundIndex + 1 < totalRounds ? (
                  <>
                    <span>¡SIGUIENTE RONDA!</span>
                    <ArrowRight className="h-6 w-6" />
                  </>
                ) : (
                  <>
                    <Trophy className="h-6 w-6" />
                    <span>¡VER RESUMEN DE LA PARTIDA!</span>
                  </>
                )}
              </button>
            ) : (
              <p className="mimic-waiting-host">
                Esperando a que el anfitrión avance a la siguiente ronda...
              </p>
            )}
          </div>
        </main>
      )}

      {/* ====================================================================
          5. RESUMEN FINAL DE LA PARTIDA
         ==================================================================== */}
      {phase === 'SUMMARY' && (
        <main className="mimic-main-container mimic-fade-in">
          <div className="mimic-phase-banner">
            <h2>🏆 ¡Resumen de la Partida!</h2>
            <p>Así quedaron las posiciones y los momentos más divertidos</p>
          </div>

          {/* Tabla general de jugadores */}
          <section className="mimic-summary-leaderboard">
            {[...players]
              .map((p) => ({
                ...p,
                finalScore: totalScores[p.id] || 0,
              }))
              .sort((a, b) => b.finalScore - a.finalScore)
              .map((p, idx) => (
                <div
                  key={p.id}
                  className={`mimic-summary-player ${idx === 0 ? 'is-champion' : ''}`}
                >
                  <span className="mimic-summary-pos">
                    {idx === 0 ? '👑' : `#${idx + 1}`}
                  </span>
                  <SafePlayerAvatar avatar={p.avatar} name={p.name} size="md" />
                  <div className="flex-1">
                    <strong>{p.name}</strong>
                  </div>
                  <span className="mimic-points-badge">{p.finalScore} pts</span>
                </div>
              ))}
          </section>

          {/* Historial ronda por ronda con reproducción de mejores momentos */}
          <section className="mimic-history-section">
            <h3>
              <Award className="inline h-5 w-5 text-[#FFD166]" /> Momentos por ronda
            </h3>
            <div className="mimic-history-grid">
              {matchHistory.map((entry) => {
                const topTake = entry.results.find((r) => !r.skipped && r.audioUrl);
                return (
                  <div key={entry.roundIndex} className="mimic-history-card">
                    <div className="mimic-history-top">
                      <span className="mimic-category-chip">
                        Ronda {entry.roundIndex + 1}
                      </span>
                      <span>{entry.challenge?.emoji}</span>
                    </div>
                    <strong>{entry.challenge?.title}</strong>

                    {topTake && (
                      <div className="mimic-history-highlight">
                        <span>
                          Destacada: <strong>{topTake.playerName}</strong>
                        </span>
                        <button
                          type="button"
                          className="mimic-btn-ghost mimic-btn-sm"
                          onClick={() => handleToggleResultReplay(topTake)}
                        >
                          {replayingResultPlayerId === topTake.playerId ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="mimic-summary-actions">
            {amIHost && (
              <button
                type="button"
                className="mimic-btn-3d mimic-btn-blue"
                onClick={handleRestartFullMatch}
              >
                <RefreshCw className="h-5 w-5" /> Volver a jugar
              </button>
            )}
            <button
              type="button"
              className="mimic-btn-3d mimic-btn-mint"
              onClick={handleGoToFinalPodium}
            >
              <Trophy className="h-5 w-5" /> Ir al Podio Final
            </button>
          </div>
        </main>
      )}
    </div>
  );
}