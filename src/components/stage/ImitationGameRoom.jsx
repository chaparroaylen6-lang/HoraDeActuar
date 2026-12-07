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
  SkipForward,
  Upload,
  FileText,
  X,
} from 'lucide-react';
import {
  REACTION_OPTIONS,
  pickSharedRoundChallenge,
  uploadImitationTake,
  uploadCustomChallengeAudio,
  cleanupImitationRoomStorage,
  computeRoundResults,
} from '../../utils/imitationGameLogic';
import {
  IMITATION_CATEGORIES,
  buildDefaultAudioPool,
  getAudioDurationSec,
} from '../../utils/defaultAudios';
import { recordMatchCompletionRewards } from '../../utils/economyStore';
import { ChaosWheelStage } from './ChaosWheelStage';
import {
  PlayerChaosStatusBadges,
  SABOTAGE_META,
} from './SabotageVisualLayer';
import '../../styles/imitationMode.css';

const POST_AUDIO_REACTION_DELAY_MS = 3000;
const EMPTY_LIST = [];
const EMPTY_OBJECT = {};

function formatRoundTimer(totalSec) {
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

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
          <circle cx="40" cy="34" r="21" fill={hair} />
          <path d="M16 78 C16 58, 64 58, 64 78 Z" fill={shirt} />
          <circle cx="40" cy="37" r="16" fill={skin} />
          <path
            d="M24 33 C26 19, 54 19, 56 33 C50 26, 30 26, 24 33 Z"
            fill={hair}
          />
          <circle cx="34" cy="37" r="2.3" fill="#150C34" />
          <circle cx="46" cy="37" r="2.3" fill="#150C34" />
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

function applyChaosWheelBonusesToResults(
  rawResults,
  nextRoundBuffs = {},
  groupNextRoundPoints = 0
) {
  return rawResults.map((r) => {
    if (r.skipped) return r;
    let bonusFromWheel = 0;
    const buff = nextRoundBuffs[r.playerId];
    if (buff?.buffType === 'double_cap30') {
      bonusFromWheel += Math.min(30, r.roundScore);
    } else if (buff?.buffType === 'next_15') {
      bonusFromWheel += 15;
    }
    if (groupNextRoundPoints > 0) {
      bonusFromWheel += groupNextRoundPoints;
    }
    return {
      ...r,
      roundScore: r.roundScore + bonusFromWheel,
    };
  });
}

export function ImitationGameRoom({
  roomCode,
  players = EMPTY_LIST,
  currentPlayer,
  localPlayerId,
  amIHost = false,
  settings = EMPTY_OBJECT,
  initialAudios = EMPTY_LIST,
  soundCatalog = EMPTY_LIST,
  broadcastEvent,
  lastEvent,
  onGameEnd,
  onLeaveRoom,
}) {
  const [roomCustomAudios, setRoomCustomAudios] = useState([]);

  const catalog = useMemo(() => {
    const base = soundCatalog.length > 0 ? soundCatalog : initialAudios;
    return buildDefaultAudioPool([...roomCustomAudios, ...base]);
  }, [roomCustomAudios, soundCatalog, initialAudios]);

  const totalRounds = Math.max(1, Number(settings.totalRounds) || 4);
  const votingEnabled = settings.votingEnabled !== false;
  const wheelEnabled = settings.wheelEnabled !== false;

  // Fases: 'RECORDING' | 'PLAYBACK' | 'VOTING' | 'RESULTS' | 'WHEEL' | 'SUMMARY'
  const [phase, setPhase] = useState('RECORDING');
  const [roundIndex, setRoundIndex] = useState(0);
  const [challenge, setChallenge] = useState(null);
  const [challengeDuration, setChallengeDuration] = useState(8);
  const [usedAudioIds, setUsedAudioIds] = useState([]);
  const [roundEndsAt, setRoundEndsAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(60);

  // Estados en vivo de los jugadores en la ronda
  const [playerStatuses, setPlayerStatuses] = useState({});
  const [submissions, setSubmissions] = useState({});

  // Grabación local del jugador
  const [micPermission, setMicPermission] = useState('idle');
  const [micError, setMicError] = useState('');
  const [isRecordingLocal, setIsRecordingLocal] = useState(false);
  const [micVolume, setMicVolume] = useState(0);
  const [localTakeBlob, setLocalTakeBlob] = useState(null);
  const [localTakeUrl, setLocalTakeUrl] = useState('');
  const [isPlayingReference, setIsPlayingReference] = useState(false);
  const [isPlayingLocalTake, setIsPlayingLocalTake] = useState(false);
  const [isSubmittingTake, setIsSubmittingTake] = useState(false);
  const [hasConfirmedTake, setHasConfirmedTake] = useState(false);

  // Modal de importación de audio con transcripción
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importTitle, setImportTitle] = useState('');
  const [importCategory, setImportCategory] = useState('Frases graciosas');
  const [importTranscript, setImportTranscript] = useState('');
  const [useImportedImmediately, setUseImportedImmediately] = useState(true);
  const [isUploadingCustom, setIsUploadingCustom] = useState(false);
  const [importError, setImportError] = useState('');

  // Fase de reproducción grupal ('PLAYBACK')
  const [playbackQueue, setPlaybackQueue] = useState([]);
  const [currentPlaybackIndex, setCurrentPlaybackIndex] = useState(0);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [isGroupAudioPlaying, setIsGroupAudioPlaying] = useState(false);
  const [isPostAudioReactionDelay, setIsPostAudioReactionDelay] = useState(false);
  const [reactions, setReactions] = useState([]);
  const [floatingBubbles, setFloatingBubbles] = useState([]);
  const [miniMessage, setMiniMessage] = useState('');

  // Fase de votación y resultados
  const [votes, setVotes] = useState({});
  const [votingEndsAt, setVotingEndsAt] = useState(null);
  const [votingSecondsLeft, setVotingSecondsLeft] = useState(18);
  const [roundResults, setRoundResults] = useState([]);
  const [replayingResultPlayerId, setReplayingResultPlayerId] = useState(null);

  // Estados de la Ruleta del Caos
  const [matchId] = useState(
    () => `${roomCode || 'local'}-${Date.now().toString(36)}`
  );
  const [shields, setShields] = useState({});
  const [nextRoundBuffs, setNextRoundBuffs] = useState({});
  const [groupNextRoundPoints, setGroupNextRoundPoints] = useState(0);
  const [activeSabotages, setActiveSabotages] = useState({});
  const [lastSabotageTargetByAttacker, setLastSabotageTargetByAttacker] = useState({});
  const [lastGlobalSabotageTarget, setLastGlobalSabotageTarget] = useState(null);
  const [visualEffectsEnabled, setVisualEffectsEnabled] = useState(true);

  // Acumulado de toda la partida
  const [totalScores, setTotalScores] = useState({});
  const [matchHistory, setMatchHistory] = useState([]);
  const uploadedPathsRef = useRef([]);
  const completionRewardsRecordedRef = useRef(false);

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
  const startedPlaybackTurnKeyRef = useRef('');

  const latestDataRef = useRef({
    playbackQueue,
    reactions,
    totalScores,
    matchHistory,
    roundIndex,
    challenge,
    votingEnabled,
    playersCount: players.length,
    nextRoundBuffs,
    groupNextRoundPoints,
  });
  latestDataRef.current = {
    playbackQueue,
    reactions,
    totalScores,
    matchHistory,
    roundIndex,
    challenge,
    votingEnabled,
    playersCount: players.length,
    nextRoundBuffs,
    groupNextRoundPoints,
  };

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
    setIsGroupAudioPlaying(false);
    setIsPostAudioReactionDelay(false);
    setReplayingResultPlayerId(null);
  }, []);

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

  const resetLocalRoundState = useCallback(
    (nextRoundIdx, nextChallenge, durationSec, endsAt, updatedUsedIds) => {
      stopAllAudios();
      startedPlaybackTurnKeyRef.current = '';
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
      setIsGroupAudioPlaying(false);
      setIsPostAudioReactionDelay(false);
      setReactions([]);
      setFloatingBubbles([]);
      setMiniMessage('');

      setVotes({});
      setVotingEndsAt(null);
      setRoundResults([]);
    },
    [stopAllAudios]
  );

  // El anfitrión inicia una ronda (o fuerza un desafío específico)
  const startNewRoundAsHost = useCallback(
    async (targetRoundIndex, currentUsedIds = [], forcedChallenge = null) => {
      const chosen =
        forcedChallenge || pickSharedRoundChallenge(catalog, currentUsedIds);
      if (!chosen) return;

      const realDuration = await getAudioDurationSec(chosen.url);
      const configuredSeconds = Math.max(60, Number(settings.recordSeconds) || 60);
      const roundDuration = Math.max(
        configuredSeconds,
        Math.ceil(realDuration) + 15
      );
      const endsAt = Date.now() + roundDuration * 1000;
      const nextUsed = currentUsedIds.includes(chosen.id)
        ? currentUsedIds
        : [...currentUsedIds, chosen.id];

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
        roomCustomAudios,
        shields,
        nextRoundBuffs,
        groupNextRoundPoints,
        activeSabotages,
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
      if (Array.isArray(data.roomCustomAudios)) {
        setRoomCustomAudios(data.roomCustomAudios);
      }
      if (data.shields) setShields(data.shields);
      if (data.nextRoundBuffs) setNextRoundBuffs(data.nextRoundBuffs);
      if (typeof data.groupNextRoundPoints === 'number') {
        setGroupNextRoundPoints(data.groupNextRoundPoints);
      }
      if (data.activeSabotages) setActiveSabotages(data.activeSabotages);
    }

    if (type === 'IMITATION_CUSTOM_AUDIO_ADDED' && data?.audioEntry) {
      setRoomCustomAudios((prev) => {
        if (prev.some((a) => a.id === data.audioEntry.id)) return prev;
        return [data.audioEntry, ...prev];
      });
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
      startedPlaybackTurnKeyRef.current = '';
      setPlaybackQueue(data.queue);
      setCurrentPlaybackIndex(0);
      setPlaybackProgress(0);
      setPhase('PLAYBACK');
    }

    if (type === 'IMITATION_PLAY_ITEM' && typeof data?.itemIndex === 'number') {
      setIsPostAudioReactionDelay(false);
      setCurrentPlaybackIndex(data.itemIndex);
      setPlaybackProgress(0);
    }

    if (type === 'IMITATION_REACTION' && data?.reaction) {
      const incoming = data.reaction;
      setReactions((prev) => {
        const isDuplicateEmoji =
          incoming.emoji &&
          incoming.emoji !== '💬' &&
          prev.some(
            (r) =>
              r.roundIndex === incoming.roundIndex &&
              r.targetPlayerId === incoming.targetPlayerId &&
              r.senderId === incoming.senderId &&
              r.emoji &&
              r.emoji !== '💬'
          );
        const isDuplicateMsg =
          Boolean(incoming.message) &&
          prev.some(
            (r) =>
              r.roundIndex === incoming.roundIndex &&
              r.targetPlayerId === incoming.targetPlayerId &&
              r.senderId === incoming.senderId &&
              Boolean(r.message)
          );
        if (isDuplicateEmoji || isDuplicateMsg) return prev;
        return [...prev, incoming];
      });
      spawnFloatingBubble(incoming);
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
      setNextRoundBuffs({});
      setGroupNextRoundPoints(0);
      setActiveSabotages({});
      setPhase('RESULTS');
    }

    if (type === 'IMITATION_ENTER_WHEEL') {
      stopAllAudios();
      setPhase('WHEEL');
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
    roomCustomAudios,
    shields,
    nextRoundBuffs,
    groupNextRoundPoints,
    activeSabotages,
    localPlayerId,
    broadcastEvent,
    resetLocalRoundState,
    stopAllAudios,
    spawnFloatingBubble,
  ]);

  // ==========================================================================
  // IMPORTAR AUDIO CON TRANSCRIPCIÓN PERSONALIZADA
  // ==========================================================================
  const handleSelectImportFile = (e) => {
    const file = e.target.files?.[0];
    setImportError('');
    if (!file) {
      setImportFile(null);
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setImportError('El audio es muy pesado (máximo 12 MB).');
      return;
    }
    setImportFile(file);
    if (!importTitle.trim()) {
      setImportTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleUploadCustomAudioSubmit = async (e) => {
    e.preventDefault();
    if (!importFile || isUploadingCustom) return;
    setImportError('');
    setIsUploadingCustom(true);

    try {
      const created = await uploadCustomChallengeAudio({
        file: importFile,
        title: importTitle,
        category: importCategory,
        transcript: importTranscript,
        roomCode,
        uploaderName: currentPlayer?.name || 'Jugador',
      });

      if (!created) {
        setImportError('No se pudo procesar el archivo de audio.');
        setIsUploadingCustom(false);
        return;
      }

      setRoomCustomAudios((prev) => [created, ...prev]);
      broadcastEvent('IMITATION_CUSTOM_AUDIO_ADDED', { audioEntry: created });

      if (amIHost && useImportedImmediately) {
        await startNewRoundAsHost(roundIndex, usedAudioIds, created);
      }

      setImportFile(null);
      setImportTitle('');
      setImportTranscript('');
      setIsImportModalOpen(false);
    } catch {
      setImportError('Ocurrió un error al subir el audio.');
    } finally {
      setIsUploadingCustom(false);
    }
  };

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
        playerName: currentPlayer?.name || 'Jugador',
        playerAvatar: currentPlayer?.avatar || null,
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
      currentPlayer?.name,
      currentPlayer?.avatar,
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

  const launchGroupPlaybackAsHost = useCallback(() => {
    if (!amIHost) return;
    const orderedQueue = players.map((p) => {
      const existing = submissions[p.id];
      if (existing) {
        return {
          ...existing,
          playerName: p.name,
          playerAvatar: p.avatar,
        };
      }
      return {
        roundIndex,
        playerId: p.id,
        playerName: p.name,
        playerAvatar: p.avatar,
        audioUrl: '',
        duration: 3,
        skipped: true,
      };
    });

    stopAllAudios();
    startedPlaybackTurnKeyRef.current = '';
    setPlaybackQueue(orderedQueue);
    setCurrentPlaybackIndex(0);
    setPlaybackProgress(0);
    setPhase('PLAYBACK');
    broadcastEvent('IMITATION_START_PLAYBACK', { queue: orderedQueue });
  }, [amIHost, players, submissions, roundIndex, stopAllAudios, broadcastEvent]);

  useEffect(() => {
    if (!amIHost || phase !== 'RECORDING' || players.length === 0) return;

    const allConnectedDone = players.every((p) => Boolean(submissions[p.id]));
    if (!allConnectedDone) return;

    const timer = setTimeout(() => {
      launchGroupPlaybackAsHost();
    }, 650);

    return () => clearTimeout(timer);
  }, [amIHost, phase, players, submissions, launchGroupPlaybackAsHost]);

  // ==========================================================================
  // FASE 2: REPRODUCCIÓN GRUPAL SECUENCIAL CON 3s DE DELAY POST-AUDIO
  // ==========================================================================
  const currentPlaybackItem = playbackQueue[currentPlaybackIndex] || null;

  const advancePlaybackOrFinish = useCallback(
    (completedIndex) => {
      if (!amIHost) return;
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      setIsPostAudioReactionDelay(false);

      const snapshot = latestDataRef.current;
      const nextIdx = completedIndex + 1;

      if (nextIdx < snapshot.playbackQueue.length) {
        setCurrentPlaybackIndex(nextIdx);
        setPlaybackProgress(0);
        broadcastEvent('IMITATION_PLAY_ITEM', { itemIndex: nextIdx });
      } else {
        const validCount = snapshot.playbackQueue.filter(
          (i) => !i.skipped && i.audioUrl
        ).length;

        if (
          snapshot.votingEnabled &&
          snapshot.playersCount > 1 &&
          validCount > 1
        ) {
          const vEndsAt = Date.now() + 18000;
          setVotes({});
          setVotingEndsAt(vEndsAt);
          setPhase('VOTING');
          broadcastEvent('IMITATION_START_VOTING', { votingEndsAt: vEndsAt });
        } else {
          const rawResults = computeRoundResults({
            submissions: snapshot.playbackQueue,
            reactions: snapshot.reactions,
            votes: {},
          });
          const results = applyChaosWheelBonusesToResults(
            rawResults,
            snapshot.nextRoundBuffs,
            snapshot.groupNextRoundPoints
          );

          setNextRoundBuffs({});
          setGroupNextRoundPoints(0);
          setActiveSabotages({});

          const nextTotals = { ...snapshot.totalScores };
          results.forEach((r) => {
            nextTotals[r.playerId] = (nextTotals[r.playerId] || 0) + r.roundScore;
          });
          const nextHistory = [
            ...snapshot.matchHistory,
            {
              roundIndex: snapshot.roundIndex,
              challenge: snapshot.challenge,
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
    [amIHost, broadcastEvent]
  );

  // Dispara el audio UNA sola vez por turno (inmune a re-renders por reacciones)
  useEffect(() => {
    if (phase !== 'PLAYBACK' || !currentPlaybackItem) return;

    const turnKey = `${roundIndex}-${currentPlaybackIndex}-${currentPlaybackItem.playerId}`;
    if (startedPlaybackTurnKeyRef.current === turnKey) {
      return;
    }
    startedPlaybackTurnKeyRef.current = turnKey;

    if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    setPlaybackProgress(0);
    setIsGroupAudioPlaying(false);
    setIsPostAudioReactionDelay(false);

    if (currentPlaybackItem.skipped || !currentPlaybackItem.audioUrl) {
      setPlaybackProgress(100);
      setIsPostAudioReactionDelay(true);
      if (amIHost) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          advancePlaybackOrFinish(currentPlaybackIndex);
        }, POST_AUDIO_REACTION_DELAY_MS);
      }
      return;
    }

    const audio = groupAudioRef.current;
    if (!audio) return;

    audio.src = currentPlaybackItem.audioUrl;
    audio.currentTime = 0;

    audio.onplay = () => {
      setIsGroupAudioPlaying(true);
      setIsPostAudioReactionDelay(false);
    };
    audio.onpause = () => {
      setIsGroupAudioPlaying(false);
    };
    audio.onended = () => {
      setIsGroupAudioPlaying(false);
      setPlaybackProgress(100);
      setIsPostAudioReactionDelay(true);
      if (amIHost) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          advancePlaybackOrFinish(currentPlaybackIndex);
        }, POST_AUDIO_REACTION_DELAY_MS);
      }
    };
    audio.onerror = () => {
      setIsGroupAudioPlaying(false);
      setIsPostAudioReactionDelay(true);
      if (amIHost) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          advancePlaybackOrFinish(currentPlaybackIndex);
        }, POST_AUDIO_REACTION_DELAY_MS);
      }
    };

    audio.play().catch(() => {
      setIsGroupAudioPlaying(false);
      if (amIHost) {
        const waitMs =
          Math.max(2000, (currentPlaybackItem.duration || 4) * 1000) +
          POST_AUDIO_REACTION_DELAY_MS;
        autoAdvanceTimerRef.current = setTimeout(() => {
          advancePlaybackOrFinish(currentPlaybackIndex);
        }, waitMs);
      }
    });
  }, [
    phase,
    roundIndex,
    currentPlaybackIndex,
    currentPlaybackItem,
    amIHost,
    advancePlaybackOrFinish,
  ]);

  const handleManualReplayGroupAudio = () => {
    const audio = groupAudioRef.current;
    if (!audio || !currentPlaybackItem?.audioUrl || isGroupAudioPlaying) return;
    audio.onended = () => {
      setIsGroupAudioPlaying(false);
      setPlaybackProgress(100);
    };
    audio.currentTime = 0;
    audio
      .play()
      .then(() => setIsGroupAudioPlaying(true))
      .catch(() => setIsGroupAudioPlaying(false));
  };

  const myReactionForCurrentTarget = useMemo(() => {
    if (!currentPlaybackItem) return null;
    return (
      reactions.find(
        (r) =>
          r.roundIndex === roundIndex &&
          r.targetPlayerId === currentPlaybackItem.playerId &&
          r.senderId === localPlayerId &&
          r.emoji &&
          r.emoji !== '💬'
      ) || null
    );
  }, [reactions, roundIndex, currentPlaybackItem, localPlayerId]);

  const myMessageForCurrentTarget = useMemo(() => {
    if (!currentPlaybackItem) return null;
    return (
      reactions.find(
        (r) =>
          r.roundIndex === roundIndex &&
          r.targetPlayerId === currentPlaybackItem.playerId &&
          r.senderId === localPlayerId &&
          Boolean(r.message)
      ) || null
    );
  }, [reactions, roundIndex, currentPlaybackItem, localPlayerId]);

  const handleSendReaction = (option, customText = '') => {
    if (!currentPlaybackItem) return;
    if (option && myReactionForCurrentTarget) return;
    if (!option && customText && myMessageForCurrentTarget) return;

    const reaction = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      roundIndex,
      targetPlayerId: currentPlaybackItem.playerId,
      senderId: localPlayerId,
      senderName: currentPlayer?.name || 'Jugador',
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
    if (!miniMessage.trim() || myMessageForCurrentTarget) return;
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
    const rawResults = computeRoundResults({
      submissions: playbackQueue,
      reactions,
      votes,
    });

    const results = applyChaosWheelBonusesToResults(
      rawResults,
      nextRoundBuffs,
      groupNextRoundPoints
    );

    // Los efectos negativos y bonificaciones de ronda duran como máximo 1 ronda
    setNextRoundBuffs({});
    setGroupNextRoundPoints(0);
    setActiveSabotages({});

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
    nextRoundBuffs,
    groupNextRoundPoints,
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

  const handleAdvanceAfterWheel = useCallback(() => {
    if (!amIHost) return;
    const nextRound = roundIndex + 1;
    if (nextRound < totalRounds) {
      startNewRoundAsHost(nextRound, usedAudioIds);
    } else {
      setPhase('SUMMARY');
      broadcastEvent('IMITATION_MATCH_SUMMARY', { totalScores, matchHistory });
    }
  }, [
    amIHost,
    roundIndex,
    totalRounds,
    startNewRoundAsHost,
    usedAudioIds,
    broadcastEvent,
    totalScores,
    matchHistory,
  ]);

  const handleNextStepFromResults = () => {
    if (!amIHost) return;
    if (wheelEnabled) {
      setPhase('WHEEL');
      broadcastEvent('IMITATION_ENTER_WHEEL', { roundIndex });
      return;
    }
    handleAdvanceAfterWheel();
  };

  useEffect(() => {
    if (phase !== 'SUMMARY' || completionRewardsRecordedRef.current) return;
    completionRewardsRecordedRef.current = true;
    const awardsCount = matchHistory.reduce(
      (count, entry) =>
        count +
        entry.results.reduce(
          (roundCount, result) => roundCount + (result.awards?.length || 0),
          0
        ),
      0
    );
    recordMatchCompletionRewards({
      mode: 'imitation',
      roundsCompleted: roundIndex + 1,
      totalRounds,
      awardsCount,
    });
  }, [phase, roundIndex, totalRounds, matchHistory]);

  const handleRestartFullMatch = () => {
    if (!amIHost) return;
    completionRewardsRecordedRef.current = false;
    setTotalScores({});
    setMatchHistory([]);
    setShields({});
    setNextRoundBuffs({});
    setGroupNextRoundPoints(0);
    setActiveSabotages({});
    setLastSabotageTargetByAttacker({});
    setLastGlobalSabotageTarget(null);
    startNewRoundAsHost(0, []);
  };

  const handleGoToFinalPodium = () => {
    const updatedPlayers = players.map((p) => ({
      ...p,
      score: totalScores[p.id] || 0,
    }));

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

  const currentItemReactions = useMemo(() => {
    if (!currentPlaybackItem) return [];
    return reactions.filter(
      (r) =>
        r.roundIndex === roundIndex &&
        r.targetPlayerId === currentPlaybackItem.playerId
    );
  }, [reactions, roundIndex, currentPlaybackItem]);

  const confirmedPlayersCount = useMemo(
    () => players.filter((p) => Boolean(submissions[p.id])).length,
    [players, submissions]
  );

  return (
    <div className="mimic-stage-shell">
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

      {/* Barra superior */}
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

        <div className="flex items-center gap-2">
          {phase === 'RECORDING' && (
            <button
              type="button"
              className="mimic-btn-ghost mimic-btn-sm"
              onClick={() => setIsImportModalOpen(true)}
            >
              <Upload className="h-4 w-4 text-[#ADF1C6]" />
              <span>Importar audio</span>
            </button>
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
        </div>
      </header>

      {/* ====================================================================
          MODAL: IMPORTAR AUDIO CON TRANSCRIPCIÓN
         ==================================================================== */}
      {isImportModalOpen && (
        <div className="mimic-modal-backdrop" role="dialog" aria-modal="true">
          <div className="mimic-modal-card mimic-fade-in">
            <div className="mimic-modal-header">
              <h3>🎵 Importar audio con transcripción</h3>
              <button
                type="button"
                className="mimic-btn-ghost mimic-btn-sm"
                onClick={() => setIsImportModalOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUploadCustomAudioSubmit} className="mimic-modal-form">
              {importError && (
                <div className="mimic-alert-error">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              <label className="mimic-field-label">
                <span>Archivo de audio (.mp3, .wav, .ogg, .m4a)</span>
                <input
                  type="file"
                  accept="audio/*"
                  required
                  onChange={handleSelectImportFile}
                  className="mimic-file-input"
                />
              </label>

              <label className="mimic-field-label">
                <span>Título del desafío</span>
                <input
                  type="text"
                  maxLength={70}
                  required
                  value={importTitle}
                  onChange={(e) => setImportTitle(e.target.value)}
                  placeholder="Ej: ¡No puede ser!"
                  className="mimic-text-input"
                />
              </label>

              <label className="mimic-field-label">
                <span>Categoría</span>
                <select
                  value={importCategory}
                  onChange={(e) => setImportCategory(e.target.value)}
                  className="mimic-text-input"
                >
                  {IMITATION_CATEGORIES.filter((c) => c !== 'Todas').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mimic-field-label">
                <span>📝 Transcripción (escribí lo que dice el audio)</span>
                <textarea
                  rows={3}
                  maxLength={240}
                  value={importTranscript}
                  onChange={(e) => setImportTranscript(e.target.value)}
                  placeholder="Escribí acá la frase o sonidos del audio para que todos puedan leerlo al imitar..."
                  className="mimic-text-input"
                />
              </label>

              {amIHost && (
                <label className="mimic-checkbox-row">
                  <input
                    type="checkbox"
                    checked={useImportedImmediately}
                    onChange={(e) => setUseImportedImmediately(e.target.checked)}
                  />
                  <span>Usar este audio en la ronda actual ahora mismo</span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="mimic-btn-ghost"
                  onClick={() => setIsImportModalOpen(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="mimic-btn-3d mimic-btn-mint"
                  disabled={!importFile || isUploadingCustom}
                >
                  <Upload className="h-4 w-4" />
                  <span>
                    {isUploadingCustom ? 'Subiendo...' : 'Guardar y compartir'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          1. FASE DE IMITACIÓN
         ==================================================================== */}
      {phase === 'RECORDING' && (
        <main className="mimic-main-container mimic-fade-in">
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
                {challenge?.uploadedBy && (
                  <span className="mimic-duration-chip">
                    Subido por {challenge.uploadedBy}
                  </span>
                )}
              </div>

              <h1 className="mimic-challenge-title">
                {challenge?.title || 'Preparando audio...'}
              </h1>
              <p className="mimic-challenge-desc">
                {challenge?.description ||
                  'Escuchá el audio original y grabá tu mejor imitación.'}
              </p>

              {challenge?.transcript && (
                <div className="mimic-transcript-box">
                  <div className="mimic-transcript-header">
                    <FileText className="h-4 w-4 text-[#FFD166]" />
                    <span>Transcripción:</span>
                  </div>
                  <p className="mimic-transcript-text">“{challenge.transcript}”</p>
                </div>
              )}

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
                  Listos: <strong>{confirmedPlayersCount}</strong> de{' '}
                  <strong>{players.length}</strong> jugadores. Esperando al resto...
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

                <div className="mimic-meter-wrapper">
                  <div className="mimic-meter-status">
                    {isRecordingLocal ? (
                      <span className="text-[#FF6B6B] font-black">
                        ● GRABANDO TU VOZ... (tocá Detener cuando termines)
                      </span>
                    ) : localTakeUrl ? (
                      <span className="text-[#ADF1C6] font-bold">
                        ✓ Toma lista — apretá el botón verde para enviarla
                      </span>
                    ) : (
                      <span className="text-[#C1B3F1]">
                        {micPermission === 'ready'
                          ? 'Micrófono listo'
                          : '1. Escuchá el audio · 2. Grabá tu voz · 3. Confirmá'}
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
                          ? 'Enviando...'
                          : '¡Confirmar y enviar imitación!'}
                      </span>
                    </button>
                  </div>
                )}

                {!isRecordingLocal && (
                  <button
                    type="button"
                    className="mimic-btn-ghost mimic-btn-sm"
                    disabled={isSubmittingTake}
                    onClick={() => handleConfirmImitation(null, true)}
                  >
                    Omitir esta ronda (sin micrófono)
                  </button>
                )}
              </>
            )}
          </section>

          <section className="mimic-players-status-grid">
            {players.map((p) => {
              const status = submissions[p.id]
                ? 'confirmed'
                : playerStatuses[p.id] || 'pending';
              const playerSabotage = activeSabotages[p.id] || null;
              const sabotageCardClass =
                visualEffectsEnabled && playerSabotage
                  ? SABOTAGE_META[playerSabotage.sabotageType]?.className || ''
                  : '';

              return (
                <div
                  key={p.id}
                  className={`mimic-player-status-card is-${status} ${sabotageCardClass}`}
                >
                  <SafePlayerAvatar avatar={p.avatar} name={p.name} size="sm" />
                  <div className="mimic-player-status-meta">
                    <strong>{p.name}</strong>
                    <span className={`mimic-status-tag tag-${status}`}>
                      {status === 'confirmed'
                        ? '✅ Listo'
                        : status === 'recording'
                        ? '🎙️ Grabando...'
                        : '⏳ Pendiente'}
                    </span>
                  </div>
                  <PlayerChaosStatusBadges
                    hasShield={Boolean(shields[p.id])}
                    nextRoundBuff={nextRoundBuffs[p.id]}
                    groupNextRoundPts={groupNextRoundPoints}
                    activeSabotage={playerSabotage}
                    visualEffectsEnabled={visualEffectsEnabled}
                  />
                </div>
              );
            })}
          </section>

          {amIHost && confirmedPlayersCount >= 1 && (
            <div className="mimic-next-round-bar">
              <button
                type="button"
                className="mimic-btn-3d mimic-btn-lavender mimic-btn-sm"
                onClick={launchGroupPlaybackAsHost}
              >
                <SkipForward className="h-4 w-4" />
                <span>
                  Pasar a escuchar imitaciones ya ({confirmedPlayersCount}/{players.length} listos)
                </span>
              </button>
            </div>
          )}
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
            {challenge?.transcript && (
              <p className="mimic-banner-transcript">“{challenge.transcript}”</p>
            )}
          </div>

          <section className="mimic-spotlight-card">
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
              <span>
                {isPostAudioReactionDelay
                  ? '⏳ 3S PARA REACCIONAR...'
                  : 'SONANDO AHORA'}
              </span>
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
                🙊 No grabó audio en esta ronda
              </p>
            ) : (
              <>
                <div className="mimic-playback-progress-box">
                  <div className="mimic-playback-bar">
                    <div
                      className="mimic-playback-fill"
                      style={{ width: `${playbackProgress}%` }}
                    />
                  </div>
                </div>

                {isPostAudioReactionDelay && (
                  <p className="mimic-delay-hint">
                    ✨ Audio finalizado — pasando al siguiente en 3 segundos...
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {!isGroupAudioPlaying && (
                    <button
                      type="button"
                      className="mimic-btn-ghost mimic-btn-sm"
                      onClick={handleManualReplayGroupAudio}
                    >
                      <Play className="h-4 w-4" />
                      <span>Volver a escuchar</span>
                    </button>
                  )}

                  {amIHost && (
                    <button
                      type="button"
                      className="mimic-btn-3d mimic-btn-blue mimic-btn-sm"
                      onClick={() => advancePlaybackOrFinish(currentPlaybackIndex)}
                    >
                      <SkipForward className="h-4 w-4" />
                      <span>
                        {currentPlaybackIndex + 1 < playbackQueue.length
                          ? 'Siguiente imitación'
                          : 'Ver resultados'}
                      </span>
                    </button>
                  )}
                </div>
              </>
            )}

            <div className="mimic-reactions-dock">
              <p className="mimic-reaction-limit-hint">
                {myReactionForCurrentTarget
                  ? `✓ Ya reaccionaste con ${myReactionForCurrentTarget.emoji} (${myReactionForCurrentTarget.label})`
                  : 'Elegí 1 reacción para esta imitación:'}
              </p>

              <div className="mimic-reaction-buttons">
                {REACTION_OPTIONS.map((opt) => {
                  const count = currentItemReactions.filter(
                    (r) => r.emoji === opt.emoji
                  ).length;
                  const isMyChosen =
                    myReactionForCurrentTarget?.emoji === opt.emoji;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(myReactionForCurrentTarget)}
                      className={`mimic-reaction-btn ${
                        isMyChosen ? 'is-selected' : ''
                      }`}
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
                  disabled={Boolean(myMessageForCurrentTarget)}
                  value={miniMessage}
                  onChange={(e) => setMiniMessage(e.target.value)}
                  placeholder={
                    myMessageForCurrentTarget
                      ? '✓ Ya enviaste tu comentario'
                      : 'Mandá 1 comentario rápido...'
                  }
                />
                <button
                  type="submit"
                  disabled={
                    Boolean(myMessageForCurrentTarget) || !miniMessage.trim()
                  }
                  className="mimic-btn-3d mimic-btn-blue mimic-btn-sm"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </section>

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

                  {res.awards?.length > 0 && (
                    <div className="mimic-awards-row">
                      {res.awards.map((aw) => (
                        <span key={aw.id} className="mimic-award-pill">
                          {aw.icon} {aw.title}
                        </span>
                      ))}
                    </div>
                  )}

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
                {wheelEnabled ? (
                  <>
                    <Sparkles className="h-6 w-6" />
                    <span>¡GIRAR RULETA DEL CAOS!</span>
                  </>
                ) : roundIndex + 1 < totalRounds ? (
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
                Esperando a que el anfitrión continúe...
              </p>
            )}
          </div>
        </main>
      )}

      {/* ====================================================================
          5. RULETA DEL CAOS (POST-RONDA)
         ==================================================================== */}
      {phase === 'WHEEL' && (
        <ChaosWheelStage
          matchId={matchId}
          roundIndex={roundIndex}
          totalRounds={totalRounds}
          players={players}
          localPlayerId={localPlayerId}
          amIHost={amIHost}
          totalScores={totalScores}
          onUpdateTotalScores={setTotalScores}
          shields={shields}
          onUpdateShields={setShields}
          nextRoundBuffs={nextRoundBuffs}
          onUpdateNextRoundBuffs={setNextRoundBuffs}
          groupNextRoundPoints={groupNextRoundPoints}
          onUpdateGroupNextRoundPoints={setGroupNextRoundPoints}
          activeSabotages={activeSabotages}
          onUpdateActiveSabotages={setActiveSabotages}
          lastSabotageTargetByAttacker={lastSabotageTargetByAttacker}
          lastGlobalSabotageTarget={lastGlobalSabotageTarget}
          onUpdateSabotageHistory={(attackerId, targetId) => {
            setLastSabotageTargetByAttacker((prev) => ({
              ...prev,
              [attackerId]: targetId,
            }));
            setLastGlobalSabotageTarget(targetId);
          }}
          visualEffectsEnabled={visualEffectsEnabled}
          onToggleVisualEffects={() => setVisualEffectsEnabled((prev) => !prev)}
          broadcastEvent={broadcastEvent}
          lastEvent={lastEvent}
          onAdvanceAfterWheel={handleAdvanceAfterWheel}
        />
      )}

      {/* ====================================================================
          6. RESUMEN FINAL DE LA PARTIDA
         ==================================================================== */}
      {phase === 'SUMMARY' && (
        <main className="mimic-main-container mimic-fade-in">
          <div className="mimic-phase-banner">
            <h2>🏆 ¡Resumen de la Partida!</h2>
            <p>Así quedaron las posiciones y los momentos más divertidos</p>
          </div>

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