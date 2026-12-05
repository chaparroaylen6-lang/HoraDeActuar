// src/components/cinema/DubbingReviewAndExport.jsx
import React, { useState, useRef, useEffect } from 'react';
import { secondsToTimecode } from '../../data/dubbingScenes';

export function DubbingReviewAndExport({
  scene,
  activeCharacters,
  characterAssignments,
  recordingsByDialogue,
  onRepeatDubbing,
  onBackToMenu,
}) {
  const videoRef = useRef(null);
  const audioElementsRef = useRef({});
  const triggeredIdsRef = useRef(new Set());

  const [volumes, setVolumes] = useState(() => {
    const initial = { originalAmbient: 0.7 };
    activeCharacters.forEach((c) => {
      initial[c.id] = 1.0;
    });
    return initial;
  });
  const [muted, setMuted] = useState({});
  const [exportStatus, setExportStatus] = useState('idle'); // 'idle' | 'exporting' | 'done' | 'error'
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState('');
  const [finalMp4Url, setFinalMp4Url] = useState('');
  const [duration, setDuration] = useState(0);

  const takesList = Object.values(recordingsByDialogue);

  // Sincronizar elementos Audio con cada toma
  useEffect(() => {
    takesList.forEach((take) => {
      if (!audioElementsRef.current[take.dialogueId] && take.audioUrl) {
        audioElementsRef.current[take.dialogueId] = new Audio(take.audioUrl);
      }
    });
  }, [takesList]);

  // Aplicar cambios de volumen/mute en tiempo real
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = muted.originalAmbient
        ? 0
        : volumes.originalAmbient ?? 0.7;
    }
    takesList.forEach((take) => {
      const el = audioElementsRef.current[take.dialogueId];
      if (!el) return;
      const isMuted = Boolean(muted[take.characterId]);
      const vol = volumes[take.characterId] ?? 1.0;
      el.volume = isMuted ? 0 : Math.min(1, vol);
    });
  }, [volumes, muted, takesList]);

  const handleVideoPlay = () => {
    triggeredIdsRef.current.clear();
  };

  const handleVideoTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const t = video.currentTime;

    takesList.forEach((take) => {
      if (
        !triggeredIdsRef.current.has(take.dialogueId) &&
        t >= take.start &&
        t <= take.start + 0.35
      ) {
        triggeredIdsRef.current.add(take.dialogueId);
        const audio = audioElementsRef.current[take.dialogueId];
        if (audio) {
          audio.currentTime = 0;
          audio.play().catch(() => {});
        }
      }
    });
  };

  const handleVideoPause = () => {
    Object.values(audioElementsRef.current).forEach((a) => a.pause());
  };

  const handlePlaySingleTake = (take) => {
    const audio = new Audio(take.audioUrl);
    audio.volume = muted[take.characterId]
      ? 0
      : Math.min(1, volumes[take.characterId] ?? 1);
    audio.play().catch(() => {});
  };

  // Exportación real MP4 mediante FFmpeg en backend (/api/dubbing/export)
  const handleExportMp4 = async () => {
    setExportStatus('exporting');
    setExportProgress(5);
    setExportError('');

    try {
      const videoResponse = await fetch(scene.videoUrl);
      const videoBlob = await videoResponse.blob();

      const formData = new FormData();
      formData.append('video', videoBlob, scene.videoFileName || 'escena.mp4');
      formData.append('ambientVolume', String(muted.originalAmbient ? 0 : volumes.originalAmbient ?? 0.7));
      formData.append('clipStart', String(scene.clipStart || 0));
      if (scene.clipEnd) formData.append('clipEnd', String(scene.clipEnd));

      const timeline = [];
      takesList.forEach((take, idx) => {
        if (!take.audioBlob) return;
        const fieldName = `take_${idx}`;
        formData.append(fieldName, take.audioBlob, `${take.dialogueId}.webm`);
        timeline.push({
          fieldName,
          start: take.start,
          volume: muted[take.characterId] ? 0 : volumes[take.characterId] ?? 1,
        });
      });

      formData.append('timeline', JSON.stringify(timeline));

      const mp4Blob = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/dubbing/export');
        xhr.responseType = 'blob';

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 50);
            setExportProgress(pct);
          }
        };

        xhr.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = 50 + Math.round((e.loaded / e.total) * 50);
            setExportProgress(pct);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setExportProgress(100);
            resolve(xhr.response);
          } else {
            reject(new Error(`Error del servidor al renderizar MP4 (${xhr.status})`));
          }
        };

        xhr.onerror = () =>
          reject(
            new Error(
              'No se pudo conectar con el servidor de renderizado FFmpeg (/api/dubbing/export).'
            )
          );

        xhr.send(formData);
      });

      const downloadUrl = URL.createObjectURL(mp4Blob);
      setFinalMp4Url(downloadUrl);
      setExportStatus('done');
    } catch (err) {
      setExportStatus('error');
      setExportError(err.message);
    }
  };

  // Pantalla de Resultado Final tras exportar el MP4
  if (exportStatus === 'done' && finalMp4Url) {
    return (
      <div className="dubbing-final-screen">
        <span className="dubbing-badge">🏆 DOBLAJE COMPLETADO</span>
        <h1>
          {scene.movieTitle}: {scene.sceneTitle}
        </h1>

        <video
          src={finalMp4Url}
          controls
          autoPlay
          className="final-result-video"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        />

        <div className="final-credits-box">
          <p>
            <strong>Duración:</strong> {secondsToTimecode(duration)}
          </p>
          <div className="final-cast-list">
            {activeCharacters.map((char) => {
              const actor = characterAssignments[char.id];
              return (
                <div key={char.id} className="final-cast-badge">
                  <span style={{ color: char.color }}>{char.name}</span>
                  <small>interpretado por {actor?.playerName || 'Sin asignar'}</small>
                </div>
              );
            })}
          </div>
        </div>

        <div className="final-result-actions">
          <a
            href={finalMp4Url}
            download={`doblaje-${scene.id}.mp4`}
            className="btn-party-primary"
          >
            ⬇️ Descargar MP4
          </a>
          <button
            type="button"
            className="btn-party-secondary"
            onClick={onRepeatDubbing}
          >
            🔄 Repetir doblaje
          </button>
          <button
            type="button"
            className="btn-party-ghost"
            onClick={onBackToMenu}
          >
            🏠 Volver al menú
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dubbing-review-screen">
      <header className="dubbing-header">
        <div>
          <span className="dubbing-badge">🎧 REVISIÓN DEL DOBLAJE</span>
          <h1>
            {scene.movieTitle} — {scene.sceneTitle}
          </h1>
        </div>
        <div className="dubbing-header-actions">
          <button
            type="button"
            className="btn-party-secondary"
            onClick={onRepeatDubbing}
          >
            🔄 Volver a grabar
          </button>
          <button
            type="button"
            className="btn-party-primary"
            disabled={exportStatus === 'exporting'}
            onClick={handleExportMp4}
          >
            {exportStatus === 'exporting'
              ? `Renderizando MP4 (${exportProgress}%)...`
              : '🎬 Exportar video final MP4'}
          </button>
        </div>
      </header>

      {exportStatus === 'exporting' && (
        <div className="export-progress-bar">
          <div
            className="export-progress-fill"
            style={{ width: `${exportProgress}%` }}
          />
        </div>
      )}

      {exportStatus === 'error' && (
        <div className="scene-audit-warning">⚠️ {exportError}</div>
      )}

      <div className="review-main-grid">
        <div>
          <video
            ref={videoRef}
            src={scene.videoUrl}
            controls
            onPlay={handleVideoPlay}
            onTimeUpdate={handleVideoTimeUpdate}
            onPause={handleVideoPause}
            className="preview-video-player"
          />
        </div>

        {/* Mezclador de pistas por participante */}
        <aside className="review-mixer-panel">
          <h3>Mezclador de voces</h3>

          <div className="mixer-channel">
            <div>
              <strong>Audio ambiental original</strong>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volumes.originalAmbient ?? 0.7}
              onChange={(e) =>
                setVolumes((prev) => ({
                  ...prev,
                  originalAmbient: Number(e.target.value),
                }))
              }
            />
            <button
              type="button"
              className="btn-party-ghost btn-sm"
              onClick={() =>
                setMuted((prev) => ({
                  ...prev,
                  originalAmbient: !prev.originalAmbient,
                }))
              }
            >
              {muted.originalAmbient ? '🔇' : '🔊'}
            </button>
          </div>

          {activeCharacters.map((char) => {
            const actor = characterAssignments[char.id];
            return (
              <div key={char.id} className="mixer-channel">
                <div>
                  <strong style={{ color: char.color }}>{char.name}</strong>
                  <small>{actor?.playerName || 'Sin jugador'}</small>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.05"
                  value={volumes[char.id] ?? 1}
                  onChange={(e) =>
                    setVolumes((prev) => ({
                      ...prev,
                      [char.id]: Number(e.target.value),
                    }))
                  }
                />
                <button
                  type="button"
                  className="btn-party-ghost btn-sm"
                  onClick={() =>
                    setMuted((prev) => ({
                      ...prev,
                      [char.id]: !prev[char.id],
                    }))
                  }
                >
                  {muted[char.id] ? '🔇' : '🔊'}
                </button>
              </div>
            );
          })}

          <h4>Tomas grabadas ({takesList.length})</h4>
          <div className="review-takes-list">
            {takesList.map((take) => (
              <div key={take.dialogueId} className="review-take-item">
                <span>
                  <strong>{take.characterName}</strong> ({secondsToTimecode(take.start)})
                </span>
                <button
                  type="button"
                  className="btn-party-secondary btn-sm"
                  onClick={() => handlePlaySingleTake(take)}
                >
                  ▶ Escuchar
                </button>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}