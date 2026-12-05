// src/components/cinema/ScriptReviewEditor.jsx
import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  auditScript,
  timecodeToSeconds,
  secondsToTimecode,
} from '../../data/dubbingScenes';

const LINE_TYPES = [
  { value: 'normal', label: '💬 Normal' },
  { value: 'grito', label: '😱 Grito' },
  { value: 'susurro', label: '🤫 Susurro' },
  { value: 'risa', label: '😂 Risa' },
  { value: 'canto', label: '🎵 Canto' },
];

function formatPreciseTimecode(sec) {
  if (sec === null || sec === undefined || Number.isNaN(sec)) return null;
  const rounded = Math.max(0, Math.round(sec * 10) / 10);
  const mins = Math.floor(rounded / 60);
  const rem = Math.round((rounded - mins * 60) * 10) / 10;
  const minStr = String(mins).padStart(2, '0');
  const secStr = Number.isInteger(rem)
    ? String(rem).padStart(2, '0')
    : rem.toFixed(1).padStart(4, '0');
  return `${minStr}:${secStr}`;
}

function escapeJsSingleQuotes(str = '') {
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' ');
}

function buildDeveloperCodeSnippet(scene, lines) {
  const chronological = [...lines].sort(
    (a, b) => (a.start ?? Number.MAX_SAFE_INTEGER) - (b.start ?? Number.MAX_SAFE_INTEGER)
  );

  const prefix = scene.id.match(/^scene-(\d+)/)?.[1]
    ? `s${scene.id.match(/^scene-(\d+)/)[1]}`
    : 'custom';

  const formattedLines = chronological.map((l, idx) => {
    const order = idx + 1;
    const lineId = l.id && !l.id.startsWith('line-') ? l.id : `${prefix}-${order}`;

    const chars = Array.isArray(l.characters) && l.characters.length > 0
      ? l.characters
      : l.character
      ? [l.character]
      : [];

    let charArg = 'null';
    if (chars.length === 1) {
      charArg = `'${escapeJsSingleQuotes(chars[0])}'`;
    } else if (chars.length > 1) {
      charArg = `[${chars.map((c) => `'${escapeJsSingleQuotes(c)}'`).join(', ')}]`;
    }

    const startTc = formatPreciseTimecode(l.start);
    const endTc = formatPreciseTimecode(l.end);
    const startArg = startTc ? `'${startTc}'` : 'null';
    const endArg = endTc ? `'${endTc}'` : 'null';
    const typeArg = `'${l.type || 'normal'}'`;
    const textArg = `'${escapeJsSingleQuotes(l.text)}'`;

    return `      line('${lineId}', ${order}, ${charArg}, ${textArg}, ${startArg}, ${endArg}, ${typeArg}),`;
  });

  return [
    `// Pegar dentro de "${scene.movieTitle} — ${scene.sceneTitle}" en src/data/dubbingScenes.js`,
    `    script: [`,
    ...formattedLines,
    `    ],`,
  ].join('\n');
}

export function ScriptReviewEditor({
  scene,
  onSaveScript,
  onRestoreOriginal,
  onClose,
}) {
  const [lines, setLines] = useState(() =>
    JSON.parse(JSON.stringify(scene.script || []))
  );
  const [selectedLineId, setSelectedLineId] = useState(
    () => scene.script?.[0]?.id || null
  );
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [devModeOpen, setDevModeOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [jsonPasteText, setJsonPasteText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);

  const videoRef = useRef(null);
  const timelineRef = useRef(null);
  const stopTimerRef = useRef(null);
  const lineCardRefs = useRef({});

  const audit = useMemo(() => auditScript(lines), [lines]);

  const characterColorMap = useMemo(() => {
    const map = {};
    (scene.characters || []).forEach((c) => {
      map[c.name] = c.color;
    });
    return map;
  }, [scene.characters]);

  const selectedLine = useMemo(
    () => lines.find((l) => l.id === selectedLineId) || null,
    [lines, selectedLineId]
  );

  // Diálogo activo en el segundo actual para mostrar subtítulo en vivo sobre el video
  const activeSubtitleLines = useMemo(() => {
    return lines.filter((l) => {
      if (typeof l.start !== 'number') return false;
      const endLimit = typeof l.end === 'number' && l.end > l.start ? l.end : l.start + 3;
      return videoTime >= l.start && videoTime <= endLimit;
    });
  }, [lines, videoTime]);

  const developerCode = useMemo(
    () => buildDeveloperCodeSnippet(scene, lines),
    [scene, lines]
  );

  const clearStopTimer = useCallback(() => {
    if (stopTimerRef.current) {
      clearInterval(stopTimerRef.current);
      stopTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearStopTimer();
  }, [clearStopTimer]);

  const seekVideoTo = useCallback((sec) => {
    const video = videoRef.current;
    if (!video || typeof sec !== 'number' || Number.isNaN(sec)) return;
    const clamped = Math.max(0, Math.min(video.duration || sec, sec));
    video.currentTime = clamped;
    setVideoTime(clamped);
  }, []);

  const handlePlayFromHere = (line) => {
    const video = videoRef.current;
    if (!video || typeof line.start !== 'number') return;
    clearStopTimer();
    setSelectedLineId(line.id);
    video.currentTime = Math.max(0, line.start);
    video.play().catch(() => {});
  };

  const handlePlayOnlySegment = (line) => {
    const video = videoRef.current;
    if (!video || typeof line.start !== 'number') return;
    clearStopTimer();
    setSelectedLineId(line.id);
    video.currentTime = Math.max(0, line.start);
    video.play().catch(() => {});

    if (typeof line.end === 'number' && line.end > line.start) {
      stopTimerRef.current = setInterval(() => {
        if (video.currentTime >= line.end) {
          video.pause();
          clearStopTimer();
        }
      }, 60);
    }
  };

  const updateLine = useCallback((id, patch) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, ...patch };
        const hasChar =
          Boolean(next.character) ||
          (Array.isArray(next.characters) && next.characters.length > 0);
        const hasTimes =
          typeof next.start === 'number' &&
          typeof next.end === 'number' &&
          next.end > next.start;
        if (hasChar && hasTimes) {
          next.needsReview = false;
        }
        return next;
      })
    );
  }, []);

  const toggleCharacterOnLine = (line, charName) => {
    const currentList = Array.isArray(line.characters)
      ? [...line.characters]
      : line.character
      ? [line.character]
      : [];

    const exists = currentList.includes(charName);
    const updatedList = exists
      ? currentList.filter((c) => c !== charName)
      : [...currentList, charName];

    updateLine(line.id, {
      characters: updatedList,
      character: updatedList[0] || null,
    });
  };

  const handleMarkIn = useCallback(() => {
    if (!selectedLine) return;
    const t = Math.round(videoTime * 10) / 10;
    const patch = { start: t };
    if (typeof selectedLine.end === 'number' && selectedLine.end <= t) {
      patch.end = Math.round((t + 2) * 10) / 10;
    }
    updateLine(selectedLine.id, patch);
  }, [selectedLine, videoTime, updateLine]);

  const handleMarkOut = useCallback(() => {
    if (!selectedLine) return;
    const t = Math.round(videoTime * 10) / 10;
    const startVal = typeof selectedLine.start === 'number' ? selectedLine.start : Math.max(0, t - 2);
    updateLine(selectedLine.id, {
      start: startVal,
      end: Math.max(Math.round((startVal + 0.2) * 10) / 10, t),
    });
  }, [selectedLine, videoTime, updateLine]);

  const handleAddLineAtCurrentTime = useCallback(() => {
    const currentSec = Math.round(videoTime * 10) / 10;
    const defaultChar =
      selectedLine?.character || scene.characters[0]?.name || null;

    const newLine = {
      id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      order: lines.length + 1,
      character: defaultChar,
      characters: defaultChar ? [defaultChar] : [],
      text: '',
      startTimecode: formatPreciseTimecode(currentSec),
      start: currentSec,
      end: Math.round((currentSec + 2.5) * 10) / 10,
      type: 'normal',
      needsReview: false,
    };

    setLines((prev) => [...prev, newLine]);
    setSelectedLineId(newLine.id);
    setTimeout(() => {
      lineCardRefs.current[newLine.id]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 50);
  }, [videoTime, selectedLine, scene.characters, lines.length]);

  // Atajos de teclado cuando no se está escribiendo en un input/textarea
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.code === 'Space') {
        e.preventDefault();
        const v = videoRef.current;
        if (v) v.paused ? v.play().catch(() => {}) : v.pause();
      } else if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        handleMarkIn();
      } else if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        handleMarkOut();
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        handleAddLineAtCurrentTime();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMarkIn, handleMarkOut, handleAddLineAtCurrentTime]);

  // Arrastre de marcadores IN / OUT en la línea de tiempo
  const startDraggingMarker = (e, line, edge) => {
    e.stopPropagation();
    if (!timelineRef.current || !videoDuration) return;
    setSelectedLineId(line.id);

    const onPointerMove = (moveEvent) => {
      const rect = timelineRef.current.getBoundingClientRect();
      const ratio = Math.max(
        0,
        Math.min(1, (moveEvent.clientX - rect.left) / rect.width)
      );
      const sec = Math.round(ratio * videoDuration * 10) / 10;

      if (edge === 'start') {
        const maxStart =
          typeof line.end === 'number' ? Math.max(0, line.end - 0.2) : videoDuration;
        const clampedStart = Math.min(sec, maxStart);
        updateLine(line.id, { start: clampedStart });
        seekVideoTo(clampedStart);
      } else {
        const minEnd = typeof line.start === 'number' ? line.start + 0.2 : 0.2;
        const clampedEnd = Math.max(sec, minEnd);
        updateLine(line.id, { end: clampedEnd });
        seekVideoTo(clampedEnd);
      }
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleTimelineClick = (e) => {
    if (!timelineRef.current || !videoDuration) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const ratio = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / rect.width)
    );
    seekVideoTo(Math.round(ratio * videoDuration * 10) / 10);
  };

  const handleDeleteLine = (id) => {
    setLines((prev) =>
      prev
        .filter((l) => l.id !== id)
        .map((l, idx) => ({ ...l, order: idx + 1 }))
    );
    if (selectedLineId === id) {
      setSelectedLineId(null);
    }
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonPasteText);
      if (!Array.isArray(parsed)) return;
      const normalized = parsed.map((item, idx) => {
        const startSec = timecodeToSeconds(item.start ?? item.startTimecode);
        const endSec = timecodeToSeconds(item.end ?? item.endTimecode);
        const chars = Array.isArray(item.characters)
          ? item.characters
          : item.character
          ? [item.character]
          : [];
        return {
          id: item.id || `imp-${Date.now()}-${idx}`,
          order: idx + 1,
          character: chars[0] || null,
          characters: chars,
          text: item.text || '',
          start: startSec,
          end: endSec,
          type: item.type || 'normal',
          needsReview: !chars.length || startSec === null || endSec === null,
        };
      });
      setLines(normalized);
      setSelectedLineId(normalized[0]?.id || null);
      setShowImportBox(false);
      setJsonPasteText('');
    } catch {
      alert('El formato JSON no es válido. Verificá las comillas y llaves.');
    }
  };

  const handleCopyDevCode = async () => {
    try {
      await navigator.clipboard.writeText(developerCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      alert('No se pudo copiar automáticamente. Seleccioná el bloque de código y copialo con Ctrl+C.');
    }
  };

  const handleSave = () => {
    clearStopTimer();
    const chronological = [...lines]
      .sort(
        (a, b) =>
          (a.start ?? Number.MAX_SAFE_INTEGER) -
          (b.start ?? Number.MAX_SAFE_INTEGER)
      )
      .map((l, idx) => ({ ...l, order: idx + 1 }));

    onSaveScript(scene.id, chronological);
  };

  const playheadPercent =
    videoDuration > 0 ? Math.min(100, (videoTime / videoDuration) * 100) : 0;

  return (
    <div className="dubbing-modal-backdrop">
      <div className="dubbing-modal script-editor-modal">
        {/* Cabecera */}
        <div className="dubbing-modal-header">
          <div>
            <span className="dubbing-badge">🎬 ESTUDIO DE GUION Y MARCADORES</span>
            <h2 style={{ margin: '0.2rem 0 0' }}>
              {scene.movieTitle} — {scene.sceneTitle}
            </h2>
          </div>

          <div className="editor-header-right">
            <button
              type="button"
              className={`btn-dev-toggle ${devModeOpen ? 'active' : ''}`}
              onClick={() => setDevModeOpen((v) => !v)}
            >
              🛠️ {devModeOpen ? 'Ocultar Modo Desarrollador' : 'Modo Desarrollador (Código)'}
            </button>
            <button
              type="button"
              className="btn-party-ghost"
              onClick={() => {
                clearStopTimer();
                onClose();
              }}
            >
              ✕ Cerrar
            </button>
          </div>
        </div>

        {/* Barra de estado de auditoría */}
        <div className="script-audit-summary">
          <span className={`audit-pill ${audit.unassignedIds.length ? 'warn' : 'ok'}`}>
            Sin personaje: {audit.unassignedIds.length}
          </span>
          <span className={`audit-pill ${audit.incompleteTimeIds.length ? 'warn' : 'ok'}`}>
            Tiempos incompletos: {audit.incompleteTimeIds.length}
          </span>
          <span className="audit-pill info">
            Simultáneos: {audit.overlappingPairs.length}
          </span>
          <span className="audit-pill time">
            ⏱ {formatPreciseTimecode(videoTime)} / {formatPreciseTimecode(videoDuration)} ({videoTime.toFixed(1)}s)
          </span>
        </div>

        {/* Panel Modo Desarrollador (bloque listo para pegar en dubbingScenes.js) */}
        {devModeOpen && (
          <div className="dev-code-panel">
            <div className="dev-code-header">
              <div>
                <strong>🛠️ Bloque listo para `src/data/dubbingScenes.js`</strong>
                <p>
                  Marcá los tiempos en el video y copiá este bloque para dejar el guion guardado permanentemente en el código.
                </p>
              </div>
              <button
                type="button"
                className="btn-party-primary"
                onClick={handleCopyDevCode}
              >
                {copiedCode ? '✅ ¡Código copiado!' : '📋 Copiar código'}
              </button>
            </div>
            <pre className="dev-code-block">
              <code>{developerCode}</code>
            </pre>
          </div>
        )}

        {/* Cuerpo principal en 2 columnas */}
        <div className="script-editor-layout">
          {/* Columna izquierda: Video + Subtítulo en vivo + Línea de tiempo con marcadores */}
          <div className="script-editor-video-col">
            <div className="editor-video-stage">
              <video
                ref={videoRef}
                src={scene.videoUrl}
                controls
                onLoadedMetadata={(e) => setVideoDuration(e.currentTarget.duration)}
                onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                className="preview-video-player"
              />

              {/* Subtítulo en vivo sobre el video */}
              {activeSubtitleLines.length > 0 && (
                <div className="live-video-subtitle-overlay">
                  {activeSubtitleLines.map((sub) => (
                    <div key={sub.id} className="live-subtitle-item">
                      <span
                        className="live-sub-char"
                        style={{
                          color: characterColorMap[sub.character] || '#FFD166',
                        }}
                      >
                        {sub.character || 'Sin asignar'}:
                      </span>{' '}
                      <span>{sub.text || '(sin texto)'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Línea de tiempo visual con marcadores arrastrables */}
            <div className="visual-timeline-card">
              <div className="visual-timeline-top">
                <small>
                  Línea de tiempo (clic para saltar · arrastrá los bordes del bloque seleccionado)
                </small>
                {selectedLine && (
                  <small className="selected-line-indicator">
                    Editando: <strong>#{selectedLine.order}</strong>{' '}
                    {selectedLine.character ? `(${selectedLine.character})` : ''}
                  </small>
                )}
              </div>

              <div
                ref={timelineRef}
                className="visual-timeline-track"
                onClick={handleTimelineClick}
              >
                {videoDuration > 0 &&
                  lines.map((l) => {
                    if (typeof l.start !== 'number') return null;
                    const endVal =
                      typeof l.end === 'number' && l.end > l.start
                        ? l.end
                        : Math.min(videoDuration, l.start + 1.5);
                    const leftPct = (l.start / videoDuration) * 100;
                    const widthPct = Math.max(
                      1.2,
                      ((endVal - l.start) / videoDuration) * 100
                    );
                    const isSelected = l.id === selectedLineId;
                    const color = characterColorMap[l.character] || '#FFD166';

                    return (
                      <div
                        key={l.id}
                        className={`timeline-segment ${isSelected ? 'selected' : ''}`}
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: color,
                        }}
                        title={`#${l.order} ${l.character || 'Sin personaje'}: ${l.text}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLineId(l.id);
                          seekVideoTo(l.start);
                        }}
                      >
                        {isSelected && (
                          <>
                            <span
                              className="timeline-handle left"
                              title="Arrastrar inicio"
                              onPointerDown={(e) => startDraggingMarker(e, l, 'start')}
                            />
                            <span
                              className="timeline-handle right"
                              title="Arrastrar fin"
                              onPointerDown={(e) => startDraggingMarker(e, l, 'end')}
                            />
                          </>
                        )}
                      </div>
                    );
                  })}

                {/* Aguja de reproducción actual */}
                <div
                  className="timeline-playhead"
                  style={{ left: `${playheadPercent}%` }}
                />
              </div>

              {/* Botonera rápida de marcadores IN / OUT */}
              <div className="marker-controls-bar">
                <button
                  type="button"
                  className="btn-marker-step"
                  onClick={() => seekVideoTo(videoTime - 0.2)}
                  title="Retroceder 0.2s"
                >
                  ⏪ -0.2s
                </button>
                <button
                  type="button"
                  className="btn-marker-step"
                  onClick={() => seekVideoTo(videoTime + 0.2)}
                  title="Avanzar 0.2s"
                >
                  +0.2s ⏩
                </button>

                <button
                  type="button"
                  className="btn-marker-in"
                  disabled={!selectedLine}
                  onClick={handleMarkIn}
                  title="Atajo de teclado: I"
                >
                  📍 Marcar Inicio [I]
                </button>
                <button
                  type="button"
                  className="btn-marker-out"
                  disabled={!selectedLine}
                  onClick={handleMarkOut}
                  title="Atajo de teclado: O"
                >
                  🏁 Marcar Fin [O]
                </button>
              </div>
            </div>

            {/* Herramientas generales */}
            <div className="script-editor-tools">
              <button
                type="button"
                className="btn-party-primary"
                onClick={handleAddLineAtCurrentTime}
                title="Atajo de teclado: N"
              >
                ➕ Nuevo diálogo aquí ({formatPreciseTimecode(videoTime)}) [N]
              </button>
              <button
                type="button"
                className="btn-party-secondary"
                onClick={() => setShowImportBox((v) => !v)}
              >
                📥 Pegar JSON
              </button>
              <button
                type="button"
                className="btn-party-ghost"
                onClick={() => {
                  onRestoreOriginal(scene.id);
                  const restored = JSON.parse(
                    JSON.stringify(scene.originalScriptBackup || [])
                  );
                  setLines(restored);
                  setSelectedLineId(restored[0]?.id || null);
                }}
              >
                ↺ Restaurar original
              </button>
            </div>

            {showImportBox && (
              <div className="json-import-box">
                <textarea
                  rows={4}
                  placeholder='[{"character":"Malcolm","text":"...","start":0,"end":2,"type":"normal"}]'
                  value={jsonPasteText}
                  onChange={(e) => setJsonPasteText(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-party-primary"
                  onClick={handleImportJson}
                >
                  Cargar transcripción
                </button>
              </div>
            )}
          </div>

          {/* Columna derecha: Lista limpia y scrolleable de diálogos */}
          <div className="script-editor-lines-col">
            {lines.length === 0 && (
              <div className="empty-script-msg">
                No hay diálogos todavía. Reproducí el video y presioná{' '}
                <strong>➕ Nuevo diálogo aquí</strong>.
              </div>
            )}

            {lines.map((line, index) => {
              const isSelected = line.id === selectedLineId;
              const isUnassigned = audit.unassignedIds.includes(line.id);
              const isTimeBad = audit.incompleteTimeIds.includes(line.id);
              const assignedList = Array.isArray(line.characters)
                ? line.characters
                : line.character
                ? [line.character]
                : [];

              return (
                <div
                  key={line.id}
                  ref={(el) => {
                    lineCardRefs.current[line.id] = el;
                  }}
                  onClick={() => setSelectedLineId(line.id)}
                  className={`script-line-row ${isSelected ? 'is-selected' : ''} ${
                    isUnassigned || isTimeBad || line.needsReview ? 'has-warning' : ''
                  }`}
                >
                  {/* Fila 1: Número, reproducción y tono */}
                  <div className="line-row-top">
                    <span className="line-number">#{index + 1}</span>

                    <button
                      type="button"
                      className="btn-line-play"
                      disabled={typeof line.start !== 'number'}
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayFromHere(line);
                      }}
                    >
                      ▶ Desde aquí
                    </button>

                    {typeof line.end === 'number' && line.end > (line.start ?? 0) && (
                      <button
                        type="button"
                        className="btn-line-segment"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePlayOnlySegment(line);
                        }}
                      >
                        🔁 Solo frase
                      </button>
                    )}

                    <select
                      className="line-type-select"
                      value={line.type || 'normal'}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        updateLine(line.id, { type: e.target.value })
                      }
                    >
                      {LINE_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="btn-line-delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteLine(line.id);
                      }}
                      title="Eliminar diálogo"
                    >
                      🗑
                    </button>
                  </div>

                  {/* Fila 2: Tiempos precisos */}
                  <div className="line-times-inputs" onClick={(e) => e.stopPropagation()}>
                    <div className="time-field-box">
                      <span>Inicio ({formatPreciseTimecode(line.start) || '--:--'})</span>
                      <div className="time-input-group">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={line.start ?? ''}
                          placeholder="0.0"
                          onChange={(e) =>
                            updateLine(line.id, {
                              start:
                                e.target.value === ''
                                  ? null
                                  : Number(e.target.value),
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateLine(line.id, {
                              start: Math.round(videoTime * 10) / 10,
                            })
                          }
                          title="Fijar al segundo actual del video"
                        >
                          📍
                        </button>
                      </div>
                    </div>

                    <div className="time-field-box">
                      <span>Fin ({formatPreciseTimecode(line.end) || '--:--'})</span>
                      <div className="time-input-group">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={line.end ?? ''}
                          placeholder="0.0"
                          onChange={(e) =>
                            updateLine(line.id, {
                              end:
                                e.target.value === ''
                                  ? null
                                  : Number(e.target.value),
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateLine(line.id, {
                              end: Math.round(videoTime * 10) / 10,
                            })
                          }
                          title="Fijar al segundo actual del video"
                        >
                          🏁
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Fila 3: Personajes */}
                  <div
                    className="line-character-selector"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {scene.characters.map((char) => {
                      const active = assignedList.includes(char.name);
                      return (
                        <button
                          key={char.id}
                          type="button"
                          className={`char-toggle-chip ${active ? 'selected' : ''}`}
                          style={{
                            borderColor: char.color,
                            backgroundColor: active ? char.color : 'rgba(255,255,255,0.06)',
                            color: active ? '#130d26' : '#f3f0ff',
                          }}
                          onClick={() => toggleCharacterOnLine(line, char.name)}
                        >
                          {char.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Fila 4: Texto */}
                  <textarea
                    rows={2}
                    className="line-dialogue-textarea"
                    value={line.text}
                    placeholder="Escribí el diálogo..."
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      updateLine(line.id, { text: e.target.value })
                    }
                  />

                  {(isUnassigned || isTimeBad || line.needsReview) && (
                    <div className="line-review-badges">
                      {isUnassigned && <span>⚠️ Falta personaje</span>}
                      {isTimeBad && <span>⚠️ Falta tiempo</span>}
                      {line.reviewNotes?.map((note, i) => (
                        <span key={i}>• {note}</span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Pie del modal */}
        <div className="dubbing-modal-footer">
          <button
            type="button"
            className="btn-party-ghost"
            onClick={() => {
              clearStopTimer();
              onClose();
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn-party-primary"
            onClick={handleSave}
          >
            💾 Guardar cambios en el guion
          </button>
        </div>
      </div>
    </div>
  );
}