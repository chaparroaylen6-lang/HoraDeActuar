// src/components/cinema/DubbingStage.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { secondsToTimecode } from '../../data/dubbingScenes';
import { getVoiceRecorderOptions } from '../../utils/dubbingAudioTransfer';

const TYPE_BADGES = {
  normal: '💬 Normal',
  grito: '😱 ¡Grito!',
  susurro: '🤫 Susurro',
  risa: '😂 Risa',
  canto: '🎵 Canto',
};

export function DubbingStage({
  scene,
  recordingStyle = 'chronological',
  myCharacter,
  currentPlayer,
  startAt,
  recordingsByDialogue,
  amIHost,
  onSaveTake,
  onFinishRecording,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const activeRecordingLineRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const previewAudioRef = useRef(null);
  const playbackTaskRef = useRef({ mode: 'idle', line: null, stopAt: null });

  const [countdown, setCountdown] = useState(recordingStyle === 'chronological' ? 3 : 0);
  const [currentTime, setCurrentTime] = useState(scene.clipStart || 0);
  const [duration, setDuration] = useState(0);
  const [micStatus, setMicStatus] = useState('requesting'); // 'requesting' | 'ready' | 'error'
  const [micError, setMicError] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [activeTaskLabel, setActiveTaskLabel] = useState('');
  const [recordingLineId, setRecordingLineId] = useState(null);
  const [listeningLineId, setListeningLineId] = useState(null);

  const allLines = useMemo(() => scene.script || [], [scene]);

  const getEffectiveEnd = useCallback((lineObj) => {
    if (!lineObj || typeof lineObj.start !== 'number') return 0;
    if (typeof lineObj.end === 'number' && lineObj.end > lineObj.start) return lineObj.end;
    const nextLine = allLines.find(
      (item) => typeof item.start === 'number' && item.start > lineObj.start
    );
    return nextLine ? nextLine.start : lineObj.start + 4;
  }, [allLines]);

  // Filtrar líneas del personaje del jugador
  const myLines = useMemo(() => {
    if (!myCharacter) return [];
    return allLines.filter((line) => {
      const chars = Array.isArray(line.characters)
        ? line.characters
        : line.character
        ? [line.character]
        : [];
      return chars.includes(myCharacter.name) || chars.includes(myCharacter.id);
    });
  }, [allLines, myCharacter]);

  // Solicitar permiso de micrófono y configurar medidor de volumen
  useEffect(() => {
    let animId = null;
    let mounted = true;

    async function initMic() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Tu navegador no soporta grabación de micrófono.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setMicStatus('ready');

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tickMeter = () => {
          analyser.getByteFrequencyData(dataArray);
          const avg =
            dataArray.reduce((sum, v) => sum + v, 0) / dataArray.length;
          setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
          animId = requestAnimationFrame(tickMeter);
        };
        tickMeter();
      } catch (err) {
        if (!mounted) return;
        setMicStatus('error');
        if (err.name === 'NotAllowedError') {
          setMicError(
            'Permiso de micrófono denegado. Habilitalo en el candado de la barra de direcciones.'
          );
        } else if (err.name === 'NotFoundError') {
          setMicError('No se detectó ningún micrófono conectado.');
        } else {
          setMicError(err.message || 'No se pudo iniciar el micrófono.');
        }
      }
    }

    initMic();
    return () => {
      mounted = false;
      if (animId) cancelAnimationFrame(animId);
      if (previewAudioRef.current) previewAudioRef.current.pause();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Sincronización de inicio mediante startAt
  useEffect(() => {
    if (recordingStyle !== 'chronological') {
      setCountdown(0);
      return;
    }
    const interval = setInterval(() => {
      const remaining = Math.ceil(((startAt || Date.now()) - Date.now()) / 1000);
      if (remaining > 0) {
        setCountdown(remaining);
      } else {
        setCountdown(0);
        clearInterval(interval);
        const video = videoRef.current;
        if (video) {
          playbackTaskRef.current = {
            mode: 'chronological',
            line: null,
            stopAt: scene.clipEnd || null,
          };
          video.muted = false;
          video.volume = 0.85;
          video.currentTime = scene.clipStart || 0;
          setActiveTaskLabel('🎬 Escena en vivo (modo cronológico)');
          video.play().catch(() => {});
        }
      }
    }, 150);

    return () => clearInterval(interval);
  }, [recordingStyle, startAt, scene.clipStart, scene.clipEnd]);

  const stopCurrentCapture = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const startCaptureForLine = (line) => {
    if (!streamRef.current || micStatus !== 'ready') return;
    if (recorderRef.current && recorderRef.current.state === 'recording') return;

    chunksRef.current = [];
    activeRecordingLineRef.current = line;
    const recorder = new MediaRecorder(
      streamRef.current,
      getVoiceRecorderOptions()
    );
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = async () => {
      const capturedLine = activeRecordingLineRef.current;
      setIsRecording(false);
      setRecordingLineId(null);
      activeRecordingLineRef.current = null;

      if (!capturedLine || chunksRef.current.length === 0) return;

      const blob = new Blob(chunksRef.current, {
        type: recorder.mimeType || 'audio/webm',
      });
      const audioUrl = URL.createObjectURL(blob);

      onSaveTake({
        dialogueId: capturedLine.id,
        characterId: myCharacter.id,
        characterName: myCharacter.name,
        userId: currentPlayer.playerId,
        userName: currentPlayer.name,
        start: capturedLine.start ?? 0,
        duration:
          typeof capturedLine.end === 'number' &&
          typeof capturedLine.start === 'number'
            ? Math.max(0.5, capturedLine.end - capturedLine.start)
            : 3,
        audioBlob: blob,
        audioUrl,
      });
    };

    recorder.start();
    setIsRecording(true);
    setRecordingLineId(line.id);
  };

  // Seguimiento de tiempo del video y disparo automático de grabación en tus líneas
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const t = video.currentTime;
    setCurrentTime(t);

    if (scene.clipEnd && t >= scene.clipEnd) {
      video.pause();
      stopCurrentCapture();
      return;
    }

    // Si estamos grabando una retoma puntual, detener al terminar esa línea
    if (retakeTargetLine && isRecording) {
      const endLimit = retakeTargetLine.end ?? retakeTargetLine.start + 4;
      if (t >= endLimit) {
        video.pause();
        stopCurrentCapture();
        setRetakeTargetLine(null);
      }
      return;
    }

    const getEffectiveEnd = (lineObj) => {
      if (typeof lineObj.end === 'number' && lineObj.end > lineObj.start) {
        return lineObj.end;
      }
      const nextLine = (scene.script || []).find(
        (item) => typeof item.start === 'number' && item.start > lineObj.start
      );
      return nextLine ? nextLine.start : (lineObj.start ?? 0) + 4;
    };

    // Detectar si corresponde hablar ahora (y aún no está grabado)
    const activeLine = myLines.find((l) => {
      if (typeof l.start !== 'number') return false;
      const endLimit = getEffectiveEnd(l);
      return t >= l.start && t <= endLimit;
    });

    if (activeLine && !recordingsByDialogue[activeLine.id] && !isRecording) {
      startCaptureForLine(activeLine);
    } else if (
      isRecording &&
      activeRecordingLineRef.current &&
      t > getEffectiveEnd(activeRecordingLineRef.current)
    ) {
      stopCurrentCapture();
    }
  };

  // Repetir una intervención específica con confirmación si ya existe grabación
  const handleRequestRetake = (line) => {
    if (recordingsByDialogue[line.id]) {
      const confirmed = window.confirm(
        `Ya grabaste el diálogo "${line.text}". ¿Confirmás reemplazar la grabación anterior?`
      );
      if (!confirmed) return;
    }

    const video = videoRef.current;
    if (!video || typeof line.start !== 'number') return;

    stopCurrentCapture();
    setRetakeTargetLine(line);
    video.currentTime = Math.max(0, line.start - 0.5);
    video.play().catch(() => {});
    startCaptureForLine(line);
  };

  const currentHighlightedLine = myLines.find(
    (l) =>
      typeof l.start === 'number' &&
      tInRange(currentTime, l.start, l.end ?? l.start + 3)
  );

  const nextUpcomingLine = myLines.find(
    (l) => typeof l.start === 'number' && l.start > currentTime
  );

  const remainingTime = Math.max(0, (scene.clipEnd || duration || 0) - currentTime);

  return (
    <div className="dubbing-stage-screen">
      {countdown > 0 && (
        <div className="dubbing-countdown-overlay">
          <span>¡Prepará tu voz!</span>
          <strong>{countdown}</strong>
        </div>
      )}

      {/* Barra superior con personaje, estado de micrófono y tiempo */}
      <header className="stage-top-bar">
        <div className="stage-player-identity">
          <span
            className="stage-char-dot"
            style={{ backgroundColor: myCharacter?.color || '#FFD166' }}
          />
          <div>
            <strong>{myCharacter?.name || 'Espectador'}</strong>
            <small>{currentPlayer.name}</small>
          </div>
        </div>

        <div className="stage-mic-indicator">
          {micStatus === 'ready' ? (
            <>
              <span className={`rec-dot ${isRecording ? 'live' : ''}`}>
                {isRecording ? '● GRABANDO' : '🎙 Micrófono listo'}
              </span>
              <div className="mic-meter-track">
                <div
                  className="mic-meter-fill"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </>
          ) : (
            <span className="mic-error-badge">⚠️ {micError}</span>
          )}
        </div>

        <div className="stage-timer">
          ⏱ Restante: <strong>{secondsToTimecode(remainingTime)}</strong>
        </div>
      </header>

      {/* Video principal + Teleprompter */}
      <div className="stage-main-grid">
        <div className="stage-video-box">
          <video
            ref={videoRef}
            src={scene.videoUrl}
            playsInline
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => stopCurrentCapture()}
            className="stage-video-element"
          />

          {/* Cue activo destacado */}
          <div
            className={`teleprompter-active-box ${
              currentHighlightedLine ? 'speaking-now' : ''
            }`}
          >
            {currentHighlightedLine ? (
              <>
                <span className="cue-type-tag">
                  {TYPE_BADGES[currentHighlightedLine.type] || '💬 Normal'}
                </span>
                <p className="cue-main-text">“{currentHighlightedLine.text}”</p>
              </>
            ) : nextUpcomingLine ? (
              <>
                <small>
                  Próximo diálogo en {secondsToTimecode(nextUpcomingLine.start)}:
                </small>
                <p className="cue-next-text">“{nextUpcomingLine.text}”</p>
              </>
            ) : (
              <p className="cue-next-text">
                Escuchá la escena o repetí alguna de tus intervenciones abajo.
              </p>
            )}
          </div>
        </div>

        {/* Lista de intervenciones del jugador */}
        <aside className="stage-script-sidebar">
          <h3>Tus intervenciones ({myLines.length})</h3>
          <div className="stage-lines-list">
            {myLines.map((line) => {
              const recorded = Boolean(recordingsByDialogue[line.id]);
              const isCurrent = currentHighlightedLine?.id === line.id;

              return (
                <div
                  key={line.id}
                  className={`stage-line-card ${isCurrent ? 'active' : ''} ${
                    recorded ? 'recorded' : ''
                  }`}
                >
                  <div className="stage-line-meta">
                    <span>
                      {secondsToTimecode(line.start)} -{' '}
                      {secondsToTimecode(line.end)}
                    </span>
                    <span>{TYPE_BADGES[line.type] || '💬'}</span>
                  </div>
                  <p>{line.text}</p>
                  <div className="stage-line-actions">
                    <span className="take-status">
                      {recordingLineId === line.id
                        ? '🔴 Grabando...'
                        : recorded
                        ? '✅ Grabado'
                        : 'Pendiente'}
                    </span>
                    <button
                      type="button"
                      className="btn-party-secondary btn-sm"
                      disabled={micStatus !== 'ready'}
                      onClick={() => handleRequestRetake(line)}
                    >
                      {recorded ? '🔄 Repetir toma' : '🎙 Grabar toma'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {amIHost && (
            <button
              type="button"
              className="btn-party-primary btn-finish-stage"
              onClick={() => {
                stopCurrentCapture();
                onFinishRecording();
              }}
            >
              Finalizar y revisar doblaje →
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}

function tInRange(t, start, end) {
  return t >= start && t <= end;
}